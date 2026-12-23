import { z } from "zod";
import { BR_STATES, MAX_INSTALLMENTS, SHIPPING_IDS } from "@/lib/domain/checkout";
import { luhnValid, onlyDigits, validExpiry } from "@/lib/domain/card";
import { isValidCpf } from "@/lib/domain/cpf";

// Esquemas zod do checkout: endereço, cartão e criação do pedido.

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const addressSchema = z.object({
  label: z
    .string()
    .trim()
    .max(30, "Apelido longo demais")
    .optional()
    .default("")
    .transform((v) => v || null),
  recipient: z
    .string()
    .trim()
    .min(2, "Informe o nome de quem recebe")
    .max(80, "Nome longo demais"),
  zipCode: z
    .string()
    .transform(onlyDigits)
    .refine((v) => v.length === 8, "CEP deve ter 8 dígitos"),
  street: z.string().trim().min(2, "Informe a rua").max(120, "Rua longa demais"),
  number: z.string().trim().min(1, "Informe o número").max(10, "Número inválido"),
  complement: z
    .string()
    .trim()
    .max(60, "Complemento longo demais")
    .optional()
    .default("")
    .transform((v) => v || null),
  neighborhood: z
    .string()
    .trim()
    .min(2, "Informe o bairro")
    .max(80, "Bairro longo demais"),
  city: z.string().trim().min(2, "Informe a cidade").max(80, "Cidade longa demais"),
  state: z
    .string()
    .trim()
    .toUpperCase()
    .refine(
      (v) => (BR_STATES as readonly string[]).includes(v),
      "Escolha uma UF válida",
    ),
  isDefault: z.boolean().optional().default(false),
});

export type AddressData = z.output<typeof addressSchema>;

export const cardSchema = z.object({
  number: z
    .string()
    .transform(onlyDigits)
    .refine((v) => luhnValid(v), "Número do cartão inválido"),
  holderName: z
    .string()
    .trim()
    .min(2, "Informe o nome impresso no cartão")
    .max(80, "Nome longo demais"),
  expiry: z
    .string()
    .trim()
    .refine((v) => validExpiry(v), "Validade inválida ou cartão expirado"),
  cvv: z.string().trim().regex(/^\d{3,4}$/, "CVV inválido"),
  installments: z.coerce
    .number()
    .int("Parcelamento inválido")
    .min(1, "Escolha o parcelamento")
    .max(MAX_INSTALLMENTS, "Parcelamento indisponível"),
});

export type CardData = z.output<typeof cardSchema>;

export const paymentSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("pix") }),
  z.object({ method: z.literal("boleto") }),
  z.object({ method: z.literal("credit_card"), card: cardSchema }),
]);

export type SimulatedPaymentInput = z.output<typeof paymentSchema>;

// CPF do pagador: obrigatório para Mercado Pago (boleto e cartão exigem; Pix usa na antifraude)
export const cpfSchema = z
  .string()
  .transform(onlyDigits)
  .refine((v) => isValidCpf(v), "CPF inválido");

// Pagamento quando o provedor é o Mercado Pago: o cartão já chega tokenizado
// pelo navegador (o número e o CVV nunca passam pelo nosso servidor).
export const mpPaymentSchema = z.discriminatedUnion("method", [
  z.object({ method: z.literal("pix"), cpf: cpfSchema }),
  z.object({ method: z.literal("boleto"), cpf: cpfSchema }),
  z.object({
    method: z.literal("credit_card"),
    cpf: cpfSchema,
    card: z.object({
      token: z.string().trim().min(10, "Cartão não validado. Volte e confira os dados."),
      paymentMethodId: z.string().trim().min(1).max(40),
      issuerId: z.string().trim().max(40).optional(),
      last4: z.string().regex(/^\d{4}$/).optional(),
      installments: z.coerce
        .number()
        .int("Parcelamento inválido")
        .min(1, "Escolha o parcelamento")
        .max(MAX_INSTALLMENTS, "Parcelamento indisponível"),
    }),
  }),
]);

export type MpPaymentInput = z.output<typeof mpPaymentSchema>;

export const cartItemSchema = z.object({
  variantId: z.string().regex(UUID_RE, "Item inválido"),
  quantity: z
    .number()
    .int("Quantidade inválida")
    .min(1, "Quantidade inválida")
    .max(99, "Quantidade máxima: 99 por item"),
});

const couponCodeRule = z
  .string()
  .trim()
  .toUpperCase()
  .max(40, "Código longo demais")
  .optional()
  .transform((v) => v || undefined);

export const quoteSchema = z.object({
  items: z
    .array(cartItemSchema)
    .min(1, "Seu carrinho está vazio")
    .max(50, "Carrinho com itens demais"),
  couponCode: couponCodeRule,
});

const orderBase = {
  items: z
    .array(cartItemSchema)
    .min(1, "Seu carrinho está vazio")
    .max(50, "Carrinho com itens demais"),
  addressId: z.string().regex(UUID_RE, "Endereço inválido"),
  shippingOptionId: z.enum(SHIPPING_IDS),
  couponCode: couponCodeRule,
};

export const placeOrderSchema = z.object({
  ...orderBase,
  payment: paymentSchema,
});

export const placeOrderMpSchema = z.object({
  ...orderBase,
  payment: mpPaymentSchema,
});

export type SimulatedOrderInput = z.output<typeof placeOrderSchema>;
export type MpOrderInput = z.output<typeof placeOrderMpSchema>;
