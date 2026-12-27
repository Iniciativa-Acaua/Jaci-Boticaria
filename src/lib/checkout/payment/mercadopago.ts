import "server-only";
import { mercadoPagoBrand } from "@/lib/domain/card";
import type { PaymentMeta } from "@/lib/domain/checkout";
import type { MpPaymentInput } from "@/lib/validators/checkout";
import type { ChargeContext, ChargeResult } from "./types";

// Integração real com o Mercado Pago (Checkout Transparente) pela Orders API:
// - Pix e boleto são criados via POST /v1/orders e confirmados por webhook (tópico "order");
// - Cartão chega já tokenizado pelo navegador (tokenização via MP.js) — o
//   número/CVV nunca passam pelo nosso servidor.
// A cobrança não envia mais notification_url: o webhook é cadastrado no painel
// do Mercado Pago (Integrações → Webhooks → evento "Order (Mercado Pago)").
// Variáveis: MERCADOPAGO_ACCESS_TOKEN, NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY e
// MERCADOPAGO_WEBHOOK_SECRET.

const MP_API = "https://api.mercadopago.com";
const PIX_TTL_MINUTES = 60;
const BOLETO_TTL_DAYS = 3;
const DAY_MS = 86_400_000;
// A busca de orders exige begin_date/end_date com intervalo de até 30 dias
const SEARCH_RANGE_MS = 29 * DAY_MS;

type MpOrderPaymentMethodResource = {
  id?: string | null;
  type?: string | null;
  token?: string | null;
  installments?: number | string | null;
  ticket_url?: string | null;
  qr_code?: string | null;
  qr_code_base64?: string | null;
  digitable_line?: string | null;
  barcode_content?: string | null;
  statement_descriptor?: string | null;
};

type MpOrderPaymentResource = {
  id?: string | number | null;
  status?: string | null;
  status_detail?: string | null;
  amount?: string | number | null;
  paid_amount?: string | number | null;
  payment_method?: MpOrderPaymentMethodResource | null;
};

type MpOrderResource = {
  id?: string | number | null;
  type?: string | null;
  status?: string | null;
  status_detail?: string | null;
  external_reference?: string | null;
  total_amount?: string | number | null;
  total_paid_amount?: string | number | null;
  created_date?: string | null;
  last_updated_date?: string | null;
  transactions?: { payments?: MpOrderPaymentResource[] | null } | null;
};

// Formato legado (Payments API), usado só para consultar pedidos antigos pelo id numérico
type LegacyPaymentResource = {
  id: number | string;
  status?: string;
  status_detail?: string | null;
  transaction_amount?: number;
  external_reference?: string | null;
  payment_method_id?: string | null;
  date_approved?: string | null;
  point_of_interaction?: {
    transaction_data?: {
      qr_code?: string | null;
      qr_code_base64?: string | null;
    };
  };
  transaction_details?: { external_resource_url?: string | null };
  barcode?: { content?: string | null };
};

export type MpPaymentSnapshot = {
  id: string;
  /** Status normalizado no vocabulário interno (approved, pending, in_process, rejected...) */
  status: string;
  statusDetail: string | null;
  externalReference: string | null;
  /** Valor em centavos */
  amountCents: number;
  paymentMethodId: string | null;
  pix: { code: string; expiresAt: string; qrBase64?: string } | null;
  boleto: { line: string; dueDate: string; url?: string } | null;
  card: { brand: string; last4: string; installments: number } | null;
  paidAt: string | null;
};

function accessToken(): string {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("MERCADOPAGO_ACCESS_TOKEN não configurado");
  return token;
}

function isoOr(value: string | null | undefined, fallback: Date | null): string | null {
  if (value) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallback ? fallback.toISOString() : null;
}

function toCents(value: string | number | null | undefined): number {
  return Math.round((Number(value) || 0) * 100);
}

function toAmount(cents: number): string {
  return (Math.round(cents) / 100).toFixed(2);
}

function stripDataUri(value: string): string {
  return value.replace(/^data:image\/\w+;base64,/, "");
}

// Converte os status da Orders API (da order ou da transação) no vocabulário
// interno usado em order-payments.ts
function mapOrderStatus(raw: string | null | undefined): string {
  switch ((raw ?? "").trim().toLowerCase()) {
    case "processed":
      return "approved";
    case "processing":
    case "in_review":
    case "created":
      return "in_process";
    case "action_required":
      return "pending";
    case "failed":
      return "rejected";
    case "canceled":
      return "cancelled";
    case "expired":
      return "expired";
    case "refunded":
      return "refunded";
    case "charged_back":
      return "charged_back";
    default:
      return "unknown";
  }
}

// Converte uma order da Orders API no snapshot que guardamos/analisamos
function orderToSnapshot(
  order: MpOrderResource,
  opts: {
    now?: Date;
    cardFallback?: { last4?: string; brand?: string; installments?: number };
  } = {},
): MpPaymentSnapshot {
  const now = opts.now ?? new Date();
  const payment = order.transactions?.payments?.[0] ?? null;
  const pm = payment?.payment_method ?? null;
  const methodId = pm?.id?.trim() || null;
  const methodType = pm?.type?.trim() || null;

  // O detalhe da transação é mais específico (ex.: rejected_by_issuer) que o da order
  const rawStatus = payment?.status ?? order.status ?? "";
  const status = mapOrderStatus(rawStatus);
  const statusDetail =
    payment?.status_detail?.trim() || order.status_detail?.trim() || null;
  const qrCode = pm?.qr_code?.trim();
  const pix = qrCode
    ? {
        code: qrCode,
        expiresAt: new Date(now.getTime() + PIX_TTL_MINUTES * 60_000).toISOString(),
        ...(pm?.qr_code_base64?.trim()
          ? { qrBase64: stripDataUri(pm.qr_code_base64.trim()) }
          : {}),
      }
    : null;

  const boletoLine = pm?.digitable_line?.trim() || pm?.barcode_content?.trim();
  const boleto = boletoLine
    ? {
        line: boletoLine,
        dueDate: new Date(now.getTime() + BOLETO_TTL_DAYS * DAY_MS).toISOString(),
        ...(pm?.ticket_url?.trim() ? { url: pm.ticket_url.trim() } : {}),
      }
    : null;

  // A resposta da order não devolve os 4 últimos dígitos; usamos os dados do pedido
  const isCard =
    methodType === "credit_card" ||
    Boolean(methodId && methodId !== "pix" && methodId !== "boleto");
  const last4 = opts.cardFallback?.last4;
  const brand =
    opts.cardFallback?.brand ??
    mercadoPagoBrand(methodId) ??
    (methodId ? methodId.charAt(0).toUpperCase() + methodId.slice(1) : "Cartão");
  const installments =
    Number(pm?.installments) || opts.cardFallback?.installments || 1;
  const card = isCard && last4 ? { brand, last4, installments } : null;

  const amountCents = toCents(
    order.total_amount ?? payment?.amount ?? order.total_paid_amount,
  );

  return {
    id: String(order.id ?? ""),
    status,
    statusDetail,
    externalReference: order.external_reference?.trim() || null,
    amountCents,
    paymentMethodId: methodId,
    pix,
    boleto,
    card,
    paidAt: status === "approved" ? isoOr(order.last_updated_date, null) : null,
  };
}

function legacyPaymentToSnapshot(
  p: LegacyPaymentResource,
  now = new Date(),
): MpPaymentSnapshot {
  const td = p.point_of_interaction?.transaction_data;
  const pixCode = td?.qr_code?.trim();
  const pix = pixCode
    ? {
        code: pixCode,
        expiresAt: new Date(now.getTime() + PIX_TTL_MINUTES * 60_000).toISOString(),
        ...(td?.qr_code_base64?.trim()
          ? { qrBase64: stripDataUri(td.qr_code_base64.trim()) }
          : {}),
      }
    : null;

  const boletoLine = p.barcode?.content?.trim();
  const boleto = boletoLine
    ? {
        line: boletoLine,
        dueDate: new Date(now.getTime() + BOLETO_TTL_DAYS * DAY_MS).toISOString(),
        ...(p.transaction_details?.external_resource_url?.trim()
          ? { url: p.transaction_details.external_resource_url.trim() }
          : {}),
      }
    : null;

  return {
    id: String(p.id),
    status: (p.status ?? "unknown").toLowerCase(),
    statusDetail: p.status_detail?.trim() || null,
    externalReference: p.external_reference?.trim() || null,
    amountCents: toCents(p.transaction_amount),
    paymentMethodId: p.payment_method_id ?? null,
    pix,
    boleto,
    card: null,
    paidAt: isoOr(p.date_approved, null),
  };
}

function splitName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    first: parts[0] ?? name.trim(),
    last: parts.length > 1 ? parts.slice(1).join(" ") : undefined,
  };
}

// Monta o corpo do POST /v1/orders conforme o meio escolhido
function buildOrderBody(
  request: MpPaymentInput,
  ctx: ChargeContext,
): Record<string, unknown> {
  const { first, last } = splitName(ctx.payer.name);
  const payer: Record<string, unknown> = {
    email: ctx.payer.email,
    first_name: first,
    ...(last ? { last_name: last } : {}),
    ...(ctx.payer.cpf
      ? { identification: { type: "CPF", number: ctx.payer.cpf } }
      : {}),
  };

  // Na Orders API os valores são strings em reais ("50.00")
  const amount = toAmount(ctx.total);
  let payment: Record<string, unknown>;

  if (request.method === "pix") {
    payment = {
      amount,
      payment_method: { id: "pix", type: "bank_transfer" },
      expiration_time: `PT${PIX_TTL_MINUTES}M`,
    };
  } else if (request.method === "boleto") {
    // Boleto exige o endereço do pagador (UF com 2 letras); vencimento padrão: 3 dias úteis
    payer.address = {
      street_name: ctx.shipping.street,
      street_number: ctx.shipping.number,
      zip_code: ctx.shipping.zipCode,
      neighborhood: ctx.shipping.neighborhood,
      state: ctx.shipping.state,
      city: ctx.shipping.city,
    };
    payment = {
      amount,
      payment_method: { id: "boleto", type: "ticket" },
    };
  } else {
    payment = {
      amount,
      payment_method: {
        id: request.card.paymentMethodId,
        type: "credit_card",
        token: request.card.token,
        installments: request.card.installments,
        statement_descriptor: "ESSENCIA",
      },
    };
  }

  // processing_mode "automatic" processa e captura na hora (equivale ao antigo capture: true)
  const body: Record<string, unknown> = {
    type: "online",
    processing_mode: "automatic",
    total_amount: amount,
    external_reference: ctx.orderId,
    description: ctx.description.slice(0, 250),
    payer,
    transactions: { payments: [payment] },
  };
  if (ctx.shipping.state) {
    body.config = { location: { state_id: `BR-${ctx.shipping.state}` } };
  }
  return body;
}

// Mensagens amigáveis para os motivos de recusa de cartão da Orders API
const CARD_DETAIL_MESSAGES: Record<string, string> = {
  insufficient_amount:
    "Saldo insuficiente no cartão. Tente outro cartão ou meio de pagamento.",
  card_insufficient_amount:
    "Saldo insuficiente no cartão. Tente outro cartão ou meio de pagamento.",
  bad_filled_card_data: "Confira os dados do cartão e tente novamente.",
  invalid_card_token:
    "Não foi possível validar o cartão. Volte e confira os dados.",
  required_call_for_authorize:
    "Autorize o pagamento com o emissor do cartão e tente novamente.",
  card_disabled:
    "Cartão desabilitado. Ative-o com o emissor ou use outro cartão.",
  high_risk:
    "Pagamento recusado pela análise de risco. Tente outro meio de pagamento.",
  max_attempts_exceeded:
    "Limite de tentativas atingido. Tente novamente mais tarde ou use outro cartão.",
  amount_limit_exceeded:
    "Valor acima do limite permitido para este cartão. Tente outro cartão ou meio de pagamento.",
  invalid_installments:
    "Parcelamento indisponível para este cartão. Escolha outro número de parcelas.",
  "3ds_challenge_expired": "A autenticação do cartão expirou. Tente novamente.",
  processing_error:
    "Não foi possível processar o pagamento agora. Tente novamente em instantes.",
};

function friendlyRejection(
  statusDetail: string | null,
  method: MpPaymentInput["method"],
): string {
  if (method === "credit_card" && statusDetail && CARD_DETAIL_MESSAGES[statusDetail]) {
    return CARD_DETAIL_MESSAGES[statusDetail];
  }
  if (method === "credit_card") {
    return "Pagamento recusado pelo emissor do cartão. Tente outro cartão ou meio de pagamento.";
  }
  return "Não foi possível gerar a cobrança. Tente novamente em instantes.";
}

// Código de erro em respostas 400 da Orders API (cause[].code / errors[].code / code)
function apiErrorCode(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  const first = (v: unknown) =>
    Array.isArray(v) && v[0] && typeof v[0] === "object"
      ? (v[0] as Record<string, unknown>).code
      : undefined;
  const code = o.code ?? first(o.cause) ?? first(o.errors);
  return typeof code === "string" && code.trim() ? code.trim() : null;
}

// Cria a cobrança (order) no Mercado Pago para um pedido já gravado no banco.
// Chamado com idempotência por orderId: reenvios não geram cobrança duplicada.
export async function createMercadoPagoCharge(
  request: MpPaymentInput,
  ctx: ChargeContext,
  now = new Date(),
): Promise<ChargeResult> {
  let token: string;
  try {
    token = accessToken();
  } catch (e) {
    console.error("[mercadopago]", e);
    return {
      ok: false,
      error: "Pagamento indisponível no momento. Tente novamente em instantes.",
    };
  }

  // Sem resposta clara (rede, timeout, 5xx) NÃO quer dizer recusado: o MP pode ter
  // cobrado. Repetimos com a mesma chave de idempotência (não duplica) e, se
  // continuar sem resposta, o pedido fica pendente até o webhook confirmar.
  const unconfirmed: ChargeResult = {
    ok: true,
    status: "pending",
    meta: { provider: "mercadopago", statusDetail: "unconfirmed" },
  };
  const body = JSON.stringify(buildOrderBody(request, ctx));
  let res: Response | null = null;
  let raw = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(`${MP_API}/v1/orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          // Idempotência: mesma chave para o mesmo pedido
          "X-Idempotency-Key": ctx.orderId,
        },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });
      raw = await res.text();
      if (res.status < 500 && res.status !== 409) break;
    } catch (e) {
      console.error(`[mercadopago] sem resposta (pedido ${ctx.orderNumber}):`, e);
      res = null;
    }
  }
  if (!res || res.status >= 500 || res.status === 409) {
    return unconfirmed;
  }

  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    // resposta não-JSON: tratada abaixo pelo status HTTP
  }

  if (!res.ok) {
    console.error(
      `[mercadopago] POST /v1/orders ${res.status} (pedido ${ctx.orderNumber}):`,
      raw.slice(0, 800),
    );
    const code = apiErrorCode(json);
    if (request.method === "credit_card" && code && CARD_DETAIL_MESSAGES[code]) {
      return { ok: false, error: CARD_DETAIL_MESSAGES[code] };
    }
    return {
      ok: false,
      error:
        res.status === 429
          ? "O serviço de pagamento está instável. Tente novamente em instantes."
          : "Não foi possível processar o pagamento. Confira os dados e tente novamente.",
    };
  }

  if (!json) return unconfirmed;

  const snapshot = orderToSnapshot(json as MpOrderResource, {
    now,
    cardFallback:
      request.method === "credit_card"
        ? {
            last4: request.card.last4,
            brand: mercadoPagoBrand(request.card.paymentMethodId) ?? undefined,
            installments: request.card.installments,
          }
        : undefined,
  });

  // O id da order (ORD...) identifica a cobrança no Mercado Pago
  const baseMeta: PaymentMeta = {
    provider: "mercadopago",
    paymentId: snapshot.id,
    ...(snapshot.statusDetail ? { statusDetail: snapshot.statusDetail } : {}),
  };

  if (snapshot.status === "approved") {
    return {
      ok: true,
      status: "paid",
      meta: {
        ...baseMeta,
        ...(snapshot.card ? { card: snapshot.card } : {}),
        ...(snapshot.pix ? { pix: snapshot.pix } : {}),
        ...(snapshot.boleto ? { boleto: snapshot.boleto } : {}),
        paidAt: snapshot.paidAt ?? now.toISOString(),
      },
    };
  }

  if (
    snapshot.status === "pending" ||
    snapshot.status === "in_process" ||
    snapshot.status === "authorized"
  ) {
    const asyncCreation = snapshot.status === "in_process";
    if (request.method === "pix") {
      if (!snapshot.pix) {
        // Criação assíncrona: o pedido segue pendente e o webhook traz o QR Code
        if (asyncCreation) return { ok: true, status: "pending", meta: baseMeta };
        console.error("[mercadopago] pix sem qr_code no retorno", snapshot.id);
        return {
          ok: false,
          error: "Não foi possível gerar o código Pix. Tente novamente.",
          meta: baseMeta,
        };
      }
      return { ok: true, status: "pending", meta: { ...baseMeta, pix: snapshot.pix } };
    }
    if (request.method === "boleto") {
      if (!snapshot.boleto) {
        if (asyncCreation) return { ok: true, status: "pending", meta: baseMeta };
        console.error(
          "[mercadopago] boleto sem linha digitável no retorno",
          snapshot.id,
        );
        return {
          ok: false,
          error: "Não foi possível gerar o boleto. Tente novamente.",
          meta: baseMeta,
        };
      }
      return {
        ok: true,
        status: "pending",
        meta: { ...baseMeta, boleto: snapshot.boleto },
      };
    }
    // Cartão em análise pelo emissor: pedido segue aguardando pagamento
    return {
      ok: true,
      status: "pending",
      meta: {
        ...baseMeta,
        ...(snapshot.card
          ? { card: snapshot.card }
          : request.method === "credit_card"
            ? {
                card: {
                  brand: mercadoPagoBrand(request.card.paymentMethodId) ?? "Cartão",
                  last4: request.card.last4 ?? "",
                  installments: request.card.installments,
                },
              }
            : {}),
      },
    };
  }

  // Status que não conhecemos: não cancela, espera o webhook
  if (snapshot.status === "unknown") {
    return { ok: true, status: "pending", meta: baseMeta };
  }

  // failed / canceled / expirados e demais status negativos
  return {
    ok: false,
    error: friendlyRejection(snapshot.statusDetail, request.method),
    meta: baseMeta,
  };
}

// Busca uma cobrança pelo id (usado pelo webhook e pelo botão do admin).
// Ids atuais são de order (ORD...); ids só de dígitos são pagamentos antigos
// criados pela Payments API e continuam consultáveis naquela API.
export async function fetchMercadoPagoPayment(
  paymentId: string,
): Promise<MpPaymentSnapshot | null> {
  const token = accessToken();
  const id = paymentId.trim();
  if (!id) return null;

  const legacy = /^\d+$/.test(id);
  const url = legacy
    ? `${MP_API}/v1/payments/${encodeURIComponent(id)}`
    : `${MP_API}/v1/orders/${encodeURIComponent(id)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(
      `Mercado Pago GET ${legacy ? "/v1/payments/" : "/v1/orders/"}${id} -> ${res.status}: ${(await res.text()).slice(0, 300)}`,
    );
  }
  const json = await res.json();
  return legacy
    ? legacyPaymentToSnapshot(json as LegacyPaymentResource)
    : orderToSnapshot(json as MpOrderResource);
}

// Procura a order de um pedido pela external_reference (fallback quando o
// id ainda não foi gravado no pedido, ex.: falha de rede após a criação).
export async function searchMercadoPagoPayment(
  orderId: string,
): Promise<MpPaymentSnapshot | null> {
  const token = accessToken();
  const now = new Date();
  const begin = new Date(now.getTime() - SEARCH_RANGE_MS);
  const qs = new URLSearchParams({
    begin_date: begin.toISOString(),
    end_date: now.toISOString(),
    external_reference: orderId,
    type: "online",
    page: "1",
    page_size: "20",
    sort_by: "created_date",
    sort_order: "desc",
  });
  const res = await fetch(`${MP_API}/v1/orders?${qs.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    throw new Error(
      `Mercado Pago GET /v1/orders -> ${res.status}: ${(await res.text()).slice(0, 300)}`,
    );
  }
  const data = (await res.json()) as { data?: MpOrderResource[] };
  const results = data.data ?? [];
  if (!results.length) return null;
  const best = results.find((r) => r.status === "processed") ?? results[0];
  return orderToSnapshot(best);
}
