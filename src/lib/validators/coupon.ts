import { z } from "zod";

// Esquemas zod de cupom. Um cupom é percentual OU de valor fixo, nunca os dois.

// Código em maiúsculas, de 3 a 24 caracteres (letras, números e hífen)
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,24}$/, "O código deve ter de 3 a 24 letras, números ou hífens");

// Data de validade como "AAAA-MM-DD" (null = sem validade); vale até 23:59 de São Paulo
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data de validade inválida")
  .nullable();

// Limite total de usos (null = ilimitado); ao atingi-lo o cupom fica esgotado
const maxUses = z
  .number()
  .int("O limite de usos deve ser um número inteiro")
  .min(1, "O limite de usos deve ser de pelo menos 1")
  .max(1_000_000, "O limite de usos é grande demais")
  .nullable();

const common = { code, expiresAt: day, maxUses, isActive: z.boolean() };

// Cupom personalizado: porcentagem ou valor fixo (em centavos).
// Discriminado por "kind": cada variante só aceita o seu próprio campo de desconto.
export const couponSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("percent"),
    ...common,
    percent: z
      .number()
      .int("A porcentagem deve ser um número inteiro")
      .min(1, "A porcentagem deve ser de 1 a 100")
      .max(100, "A porcentagem deve ser de 1 a 100"),
  }),
  z.object({
    kind: z.literal("amount"),
    ...common,
    amount: z
      .number()
      .int()
      .min(100, "O valor mínimo é R$ 1,00")
      .max(10_000_000, "O valor é alto demais"),
  }),
]);

export type CouponInput = z.infer<typeof couponSchema>;

// Gerador aleatório de cupom percentual; `days` é a validade em dias (null = sem validade)
export const generateSchema = z.object({
  percent: z
    .number()
    .int("A porcentagem deve ser um número inteiro")
    .min(1, "A porcentagem deve ser de 1 a 100")
    .max(100, "A porcentagem deve ser de 1 a 100"),
  days: z.number().int().min(1).max(730).nullable(),
  maxUses,
});