// Tokenização de cartão no navegador via Mercado Pago JS SDK (MP.js v2).
// O número do cartão e o CVV vão direto para o Mercado Pago; nosso servidor
// recebe apenas o token de uso único. Só é usado quando o provedor é mercadopago.

import {
  detectCardBrand,
  expiryParts,
  mercadoPagoBrand,
  mercadoPagoMethodId,
  onlyDigits,
} from "@/lib/domain/card";

const MP_SDK_URL = "https://sdk.mercadopago.com/js/v2";

type MpPaymentMethod = { id: string; payment_type_id?: string };

type MpInstance = {
  getPaymentMethods(input: {
    bin: string;
  }): Promise<{ results?: MpPaymentMethod[] }>;
  getIssuers(input: {
    bin: string;
    paymentMethodId: string;
  }): Promise<{ id: string | number }[]>;
  createCardToken(input: {
    cardNumber: string;
    cardholderName: string;
    cardExpirationMonth: string;
    cardExpirationYear: string;
    securityCode: string;
    identificationType: string;
    identificationNumber: string;
  }): Promise<{ id?: string }>;
};

type MercadoPagoCtor = new (
  publicKey: string,
  options?: { locale?: string },
) => MpInstance;

declare global {
  interface Window {
    MercadoPago?: MercadoPagoCtor;
  }
}

export type MpCardToken = {
  token: string;
  paymentMethodId: string;
  issuerId?: string;
  last4: string;
  brand: string;
};

let sdkPromise: Promise<void> | null = null;

function loadSdk(): Promise<void> {
  if (window.MercadoPago) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = MP_SDK_URL;
      script.async = true;
      script.addEventListener("load", () => resolve(), { once: true });
      script.addEventListener(
        "error",
        () => {
          sdkPromise = null;
          reject(
            new Error(
              "Não foi possível carregar o Mercado Pago. Verifique sua conexão e tente novamente.",
            ),
          );
        },
        { once: true },
      );
      document.head.appendChild(script);
    });
  }
  return sdkPromise;
}

const GENERIC_ERROR =
  "Não foi possível validar o cartão. Confira os dados e tente novamente.";

function translateMpError(raw: string): string {
  const msg = raw.toLowerCase();
  if (msg.includes("card number") || msg.includes("cardnumber"))
    return "Número do cartão inválido.";
  if (msg.includes("security code") || msg.includes("cvv"))
    return "CVV inválido.";
  if (msg.includes("expiration") || msg.includes("expiry"))
    return "Validade do cartão inválida.";
  if (msg.includes("identification") || msg.includes("cpf"))
    return "CPF inválido.";
  if (msg.includes("cardholder") || msg.includes("holder"))
    return "Nome impresso no cartão inválido.";
  return GENERIC_ERROR;
}

// O MP.js rejeita com array/objeto contendo message/description/cause
function mpErrorText(e: unknown): string {
  const strings: string[] = [];
  const collect = (v: unknown) => {
    if (!v) return;
    if (typeof v === "string") {
      strings.push(v);
      return;
    }
    if (Array.isArray(v)) {
      v.forEach(collect);
      return;
    }
    if (typeof v === "object") {
      const o = v as Record<string, unknown>;
      collect(o.message);
      collect(o.description);
      collect(o.cause);
    }
  };
  collect(e);
  const joined = strings.join(" ").trim();
  return joined ? translateMpError(joined) : GENERIC_ERROR;
}

export async function tokenizeCard(input: {
  publicKey: string;
  card: { number: string; holderName: string; expiry: string; cvv: string };
  cpf: string;
}): Promise<MpCardToken> {
  const publicKey = input.publicKey.trim();
  if (!publicKey) {
    throw new Error("Pagamento com cartão indisponível no momento.");
  }

  const digits = onlyDigits(input.card.number);
  const expiry = expiryParts(input.card.expiry);
  if (!expiry) throw new Error("Validade inválida (use o formato MM/AA)");

  await loadSdk();
  const Ctor = window.MercadoPago;
  if (!Ctor) throw new Error("Não foi possível carregar o Mercado Pago.");
  const mp = new Ctor(publicKey, { locale: "pt-BR" });

  const bin = digits.slice(0, 6);
  let paymentMethodId: string | null = null;
  let issuerId: string | undefined;

  try {
    const methods = await mp.getPaymentMethods({ bin });
    const list = methods?.results ?? [];
    const credit =
      list.find((m) => m.payment_type_id === "credit_card") ?? list[0];
    if (!credit?.id) {
      throw new Error("Bandeira não aceita. Confira o número do cartão.");
    }
    paymentMethodId = credit.id;
    try {
      const issuers = await mp.getIssuers({
        bin,
        paymentMethodId: credit.id,
      });
      if (issuers?.length) issuerId = String(issuers[0].id);
    } catch {
      // emissor é opcional no pagamento
    }
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("Bandeira")) throw e;
    // Consulta de meios indisponível: tenta pelo mapa local de bandeiras
    paymentMethodId = mercadoPagoMethodId(detectCardBrand(digits));
    if (!paymentMethodId) {
      throw new Error("Bandeira não aceita. Confira o número do cartão.");
    }
  }

  let tokenId: string | undefined;
  try {
    const res = await mp.createCardToken({
      cardNumber: digits,
      cardholderName: input.card.holderName.trim(),
      cardExpirationMonth: String(expiry.month).padStart(2, "0"),
      cardExpirationYear: String(expiry.year),
      securityCode: input.card.cvv.trim(),
      identificationType: "CPF",
      identificationNumber: onlyDigits(input.cpf),
    });
    tokenId = res?.id;
  } catch (e) {
    throw new Error(mpErrorText(e));
  }
  if (!tokenId) throw new Error(GENERIC_ERROR);

  return {
    token: tokenId,
    paymentMethodId,
    ...(issuerId ? { issuerId } : {}),
    last4: digits.slice(-4),
    brand: mercadoPagoBrand(paymentMethodId) ?? detectCardBrand(digits),
  };
}
