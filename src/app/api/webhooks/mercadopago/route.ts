import { timingSafeEqual } from "node:crypto";
import { NextResponse, after } from "next/server";
import { applyMercadoPagoSnapshot } from "@/lib/checkout/order-payments";
import { fetchMercadoPagoPayment } from "@/lib/checkout/payment/mercadopago";
import { notifyOrderCanceled, notifyPaymentApproved } from "@/lib/notifications/orders";
import { sendOwnerWhatsApp } from "@/lib/notifications/whatsapp";

// Webhook do Mercado Pago: o MP só avisa "houve mudança na order/pagamento X".
// Buscamos a cobrança na API do MP (fonte da verdade) e aplicamos ao pedido.
// O segredo na URL (?secret=...) é cadastrado junto com a URL no painel do MP
// (Integrações → Webhooks → evento "Order (Mercado Pago)").

type WebhookBody = {
  type?: string;
  topic?: string;
  action?: string;
  data?: { id?: string | number };
};

function secretMatches(expected: string, given: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const url = new URL(request.url);

  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  if (secret && !secretMatches(secret, url.searchParams.get("secret") ?? "")) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // Notificações podem vir no corpo (webhook) ou na query string (IPN)
  let type = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "";
  let dataId = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "";
  try {
    const body = (await request.json()) as WebhookBody;
    if (body.type) type = body.type;
    else if (body.topic) type = body.topic;
    if (body.data?.id !== undefined) dataId = String(body.data.id);
  } catch {
    // corpo vazio ou não-JSON: segue com o que veio na URL
  }

  // Tópicos tratados: "order"/"orders" (Orders API) e "payment" (pagos antigos
  // da Payments API). Outros (merchant_order etc.) só precisam de 200.
  const topic = type.trim().toLowerCase();
  const handled = topic === "order" || topic === "orders" || topic === "payment";
  if (!handled || !dataId) {
    return NextResponse.json({ ok: true });
  }

  try {
    // O id decide o endpoint: ORD... (order) ou numérico (pagamento legado)
    const snapshot = await fetchMercadoPagoPayment(dataId);
    if (snapshot) {
      const result = await applyMercadoPagoSnapshot(snapshot);
      if (result.orderId) {
        const orderId = result.orderId;
        if (result.becamePaid) after(() => notifyPaymentApproved(orderId));
        else if (result.canceled) after(() => notifyOrderCanceled(orderId));
        if (result.refundNeeded) {
          after(() =>
            sendOwnerWhatsApp(
              `⚠️ Pagamento recebido em um pedido CANCELADO. Faça o estorno no Mercado Pago (cobrança ${snapshot.id}).`,
            ),
          );
        }
      }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[webhook mercadopago] erro ao processar:", e);
    // 500 faz o Mercado Pago reenviar a notificação
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
