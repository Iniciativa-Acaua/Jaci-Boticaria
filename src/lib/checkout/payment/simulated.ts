import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { detectCardBrand, onlyDigits } from "@/lib/domain/card";
import type { SimulatedPaymentInput } from "@/lib/validators/checkout";
import type { ChargeContext, ChargeResult } from "./types";

// Provedor SIMULADO: nenhuma cobrança real é feita e nenhum dado sensível do
// cartão é persistido (apenas bandeira, 4 últimos dígitos e parcelas).
// Usado só em desenvolvimento/demonstração (ver getPaymentProvider).

const PIX_TTL_MINUTES = 30;
const BOLETO_TTL_DAYS = 3;
const DAY_MS = 86_400_000;

const randomDigits = (length: number) =>
  Array.from({ length }, () => randomInt(10)).join("");

// Linha digitável no formato AAAAA.BBBBB CCCCC.DDDDDD EEEEE.FFFFFF G NNNNNNNNNNNNNN
function boletoLine(): string {
  const d = randomDigits(47);
  return [
    `${d.slice(0, 5)}.${d.slice(5, 10)}`,
    `${d.slice(10, 15)}.${d.slice(15, 21)}`,
    `${d.slice(21, 26)}.${d.slice(26, 32)}`,
    d.slice(32, 33),
    d.slice(33, 47),
  ].join(" ");
}

export function createSimulatedCharge(
  request: SimulatedPaymentInput,
  _ctx: ChargeContext,
  now = new Date(),
): ChargeResult {
  if (request.method === "pix") {
    const code = `PIX-SIMULADO-ESSENCIA-${randomBytes(16).toString("hex").toUpperCase()}`;
    return {
      ok: true,
      status: "pending",
      meta: {
        simulated: true,
        provider: "simulated",
        pix: {
          code,
          expiresAt: new Date(now.getTime() + PIX_TTL_MINUTES * 60_000).toISOString(),
        },
      },
    };
  }

  if (request.method === "boleto") {
    return {
      ok: true,
      status: "pending",
      meta: {
        simulated: true,
        provider: "simulated",
        boleto: {
          line: boletoLine(),
          dueDate: new Date(now.getTime() + BOLETO_TTL_DAYS * DAY_MS).toISOString(),
        },
      },
    };
  }

  // Cartão é aprovado na hora no simulador
  const digits = onlyDigits(request.card.number);
  return {
    ok: true,
    status: "paid",
    meta: {
      simulated: true,
      provider: "simulated",
      card: {
        brand: detectCardBrand(digits),
        last4: digits.slice(-4),
        installments: request.card.installments,
      },
      paidAt: now.toISOString(),
    },
  };
}
