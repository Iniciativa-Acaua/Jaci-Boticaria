import { formatPrice } from "../utils/format";

export type CouponStatus = "ativo" | "inativo" | "expirado" | "esgotado";

export const STATUS_META: Record<
  CouponStatus,
  { label: string; className: string; dot: string }
> = {
  ativo: { label: "Ativo", className: "bg-green-50 text-green-700", dot: "bg-green-500" },
  inativo: { label: "Inativo", className: "bg-ink/10 text-ink/60", dot: "bg-ink/40" },
  expirado: { label: "Expirado", className: "bg-red-50 text-red-700", dot: "bg-red-500" },
  esgotado: { label: "Esgotado", className: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
};

// Dados que vão do servidor para os componentes do navegador
export type CouponDTO = {
  id: string;
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  expiresAt: string | null; // ISO
  isActive: boolean;
  maxUses: number | null;
  usesCount: number;
  createdAt: string; // ISO
  status: CouponStatus;
};

// Ordem de prioridade: inativo > expirado > esgotado > ativo
export function couponStatus(
  c: {
    isActive: boolean;
    expiresAt: Date | null;
    maxUses: number | null;
    usesCount: number;
  },
  now: Date,
): CouponStatus {
  if (!c.isActive) return "inativo";
  if (c.expiresAt && c.expiresAt <= now) return "expirado";
  if (c.maxUses !== null && c.usesCount >= c.maxUses) return "esgotado";
  return "ativo";
}

// "20%" ou "R$ 30,00"
export function formatDiscount(c: {
  percentOff: number | null;
  amountOff: number | null;
}) {
  return c.percentOff !== null ? `${c.percentOff}%` : formatPrice(c.amountOff ?? 0);
}

// Quanto o cupom abate de um subtotal (em centavos). Será usado no checkout.
export function calcDiscount(
  c: { percentOff: number | null; amountOff: number | null },
  subtotal: number,
) {
  if (c.percentOff !== null) return Math.round((subtotal * c.percentOff) / 100);
  return Math.min(c.amountOff ?? 0, subtotal);
}

export const PERCENT_PRESETS = [10, 20, 30, 40, 50] as const;

export const EXPIRATION_OPTIONS = [
  { value: "7", label: "7 dias" },
  { value: "15", label: "15 dias" },
  { value: "30", label: "30 dias" },
  { value: "60", label: "60 dias" },
  { value: "90", label: "90 dias" },
  { value: "180", label: "6 meses" },
  { value: "", label: "Sem expiração" },
];

export const USAGE_OPTIONS = [
  { value: "", label: "Usos ilimitados" },
  { value: "1", label: "Uso único" },
  { value: "10", label: "10 usos" },
  { value: "50", label: "50 usos" },
  { value: "100", label: "100 usos" },
  { value: "500", label: "500 usos" },
];

export const COUPON_SORTS = [
  { value: "recentes", label: "Mais recentes" },
  { value: "expiracao", label: "Expiração mais próxima" },
  { value: "desconto", label: "Maior desconto" },
  { value: "usos", label: "Mais usados" },
  { value: "codigo", label: "Código (A–Z)" },
] as const;
export type CouponSort = (typeof COUPON_SORTS)[number]["value"];