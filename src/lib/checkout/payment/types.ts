import type { PaymentMeta } from "@/lib/domain/checkout";

export type PaymentProviderId = "simulated" | "mercadopago";

// Contexto do pedido já gravado no banco (transação confirmada) para cobrar no provedor
export type ChargeContext = {
  orderId: string;
  orderNumber: number;
  /** Total em centavos */
  total: number;
  description: string;
  payer: { email: string; name: string; cpf: string | null };
  shipping: {
    recipient: string;
    zipCode: string;
    street: string;
    number: string;
    complement: string | null;
    neighborhood: string;
    city: string;
    state: string;
  };
};

export type ChargeResult =
  | { ok: true; status: "pending" | "paid"; meta: PaymentMeta }
  | { ok: false; error: string; meta?: PaymentMeta };
