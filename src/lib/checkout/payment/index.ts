import "server-only";
import type { MpPaymentInput, SimulatedPaymentInput } from "@/lib/validators/checkout";
import { createMercadoPagoCharge } from "./mercadopago";
import { createSimulatedCharge } from "./simulated";
import type { ChargeContext, ChargeResult, PaymentProviderId } from "./types";

export type { ChargeContext, ChargeResult, PaymentProviderId } from "./types";

// Provedor efetivo de pagamento:
// - PAYMENT_PROVIDER=simulated | mercadopago força um dos dois;
// - sem a variável, usa Mercado Pago se as chaves estiverem configuradas,
//   senão cai no simulado (apenas para desenvolvimento — em produção o
//   checkout bloqueia pagamentos simulados, ver placeOrderAction).
export function getPaymentProvider(): PaymentProviderId {
  const forced = process.env.PAYMENT_PROVIDER?.trim().toLowerCase();
  if (forced === "simulated") return "simulated";
  if (forced === "mercadopago") return "mercadopago";
  const configured = Boolean(
    process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() &&
      process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY?.trim(),
  );
  return configured ? "mercadopago" : "simulated";
}

// Executa a cobrança no provedor ativo. O chamador valida a entrada com o
// schema correspondente ao provedor (placeOrderSchema ou placeOrderMpSchema).
export async function createCharge(
  request: SimulatedPaymentInput | MpPaymentInput,
  ctx: ChargeContext,
): Promise<ChargeResult> {
  if (getPaymentProvider() === "mercadopago") {
    return createMercadoPagoCharge(request as MpPaymentInput, ctx);
  }
  return createSimulatedCharge(request as SimulatedPaymentInput, ctx);
}
