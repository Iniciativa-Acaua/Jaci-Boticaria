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