// Regras do checkout compartilhadas entre cliente e servidor.
// Sem imports com "@/": o drizzle-kit carrega este arquivo pelos tipos do schema.

export const BR_STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export const SHIPPING_OPTIONS = [
  { id: "standard", label: "Entrega padrão", eta: "5 a 8 dias úteis", price: 1990 },
  { id: "express", label: "Entrega expressa", eta: "2 a 4 dias úteis", price: 3490 },
] as const;

export type ShippingOptionId = (typeof SHIPPING_OPTIONS)[number]["id"];
export const SHIPPING_IDS = SHIPPING_OPTIONS.map((o) => o.id) as [
  ShippingOptionId,
  ...ShippingOptionId[],
];

// A partir deste subtotal (em centavos) a entrega padrão sai de graça.
export const FREE_SHIPPING_FROM = 29900;

// Valor do frete em centavos para a opção escolhida
export function calcShipping(optionId: ShippingOptionId, subtotal: number): number {
  const option = SHIPPING_OPTIONS.find((o) => o.id === optionId);
  if (!option) return 0;
  if (option.id === "standard" && subtotal >= FREE_SHIPPING_FROM) return 0;
  return option.price;
}

export const PAYMENT_METHODS = [
  { id: "pix", label: "Pix", description: "Aprovação imediata" },
  { id: "credit_card", label: "Cartão de crédito", description: "Em até 6x sem juros" },
  { id: "boleto", label: "Boleto bancário", description: "Vencimento em 3 dias" },
] as const;

export type PaymentMethodId = (typeof PAYMENT_METHODS)[number]["id"];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  pix: "Pix",
  credit_card: "Cartão de crédito",
  boleto: "Boleto bancário",
};

export const MAX_INSTALLMENTS = 6;

export const ORDER_STATUSES = [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "canceled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string; dot: string }
> = {
  pending: {
    label: "Aguardando pagamento",
    className: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  paid: {
    label: "Pagamento aprovado",
    className: "bg-green-50 text-green-700",
    dot: "bg-green-500",
  },
  shipped: {
    label: "Enviado",
    className: "bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
  },
  delivered: {
    label: "Entregue",
    className: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-600",
  },
  canceled: {
    label: "Cancelado",
    className: "bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
};

// Próximos status permitidos a partir de cada etapa (usado pelo painel admin).
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "canceled"],
  paid: ["shipped", "canceled"],
  shipped: ["delivered"],
  delivered: [],
  canceled: [],
};

export type AddressDTO = {
  id: string;
  label: string | null;
  recipient: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
};

// "01310100" -> "01310-100"
export const formatZip = (zip: string) =>
  zip.replace(/^(\d{5})(\d{3})$/, "$1-$2");

// Linha única do endereço (ex.: "Av. Paulista, 1000 · Bela Vista — São Paulo/SP")
export const formatAddressLine = (a: {
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
  state: string;
}) =>
  `${a.street}, ${a.number}${a.complement ? ` · ${a.complement}` : ""} — ${a.neighborhood}, ${a.city}/${a.state}`;

// Dados de pagamento gravados em orders.payment_meta (jsonb).
// `provider` identifica quem processou (simulado só em dev/demonstração).
export type PaymentMeta = {
  simulated?: boolean;
  provider?: "simulated" | "mercadopago";
  // Id do pagamento no gateway (Mercado Pago)
  paymentId?: string;
  // Motivo/etapa retornada pelo gateway (ex.: insufficient_amount, waiting_transfer)
  statusDetail?: string;
  pix?: { code: string; expiresAt: string; qrBase64?: string };
  boleto?: { line: string; dueDate: string; url?: string };
  card?: { brand: string; last4: string; installments: number };
  paidAt?: string;
  canceledAt?: string;
  // Dinheiro recebido de um pedido já cancelado: estornar no Mercado Pago
  refundNeeded?: boolean;
};
