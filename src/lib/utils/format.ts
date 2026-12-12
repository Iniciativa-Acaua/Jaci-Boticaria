const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// 34990 (centavos) -> "R$ 349,90"
export const formatPrice = (cents: number) => brl.format(cents / 100);

// 2300 -> "2,3k"
export function formatCount(n: number) {
  if (n < 1000) return String(n);
  return `${(n / 1000).toFixed(1).replace(".0", "").replace(".", ",")}k`;
}

// { volumeMl: 100 } -> "100ml" | { size: "M", color: "Preto" } -> "M · Preto"
export function variantLabel(v: {
  volumeMl: number | null;
  size: string | null;
  color: string | null;
}) {
  if (v.volumeMl) return `${v.volumeMl}ml`;
  return [v.size, v.color].filter(Boolean).join(" · ");
}

const TZ = "America/Sao_Paulo";

// "31/12/2025"
export const formatDate = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(d));

// "31/12/2025 23:59"
export const formatDateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date(d))
    .replace(",", "");

// "2025-12-31", o formato do <input type="date">
export const toDateInput = (d: Date | string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(d));