import type { ProductType } from "@/lib/domain/product-options";

// Helpers e tipos dos formulários de produto: leitura/conversão de FormData
// (usada ao enviar para as server actions) e formatos dos dados iniciais de edição.

// Categoria exibida no select; `type` indica se é de perfume ou roupa
export type CategoryOption = { id: string; name: string; type: ProductType };

// Lê um campo de texto do FormData, sempre string e sem espaços nas pontas
export const str = (fd: FormData, key: string) =>
  String(fd.get(key) ?? "").trim();

// Vários inputs com o mesmo name viram uma lista, na ordem da tela
export const rows = (fd: FormData, key: string) =>
  fd.getAll(key).map((v) => String(v).trim());

// "a, b, c" -> ["a", "b", "c"] (descarta itens vazios; usado nas notas do perfume)
export const csv = (value: string) =>
  value.split(",").map((s) => s.trim()).filter(Boolean);

// Uma entrada por linha (usado nas URLs de imagem); descarta linhas vazias
export const lines = (value: string) =>
  value.split("\n").map((s) => s.trim()).filter(Boolean);

// Preços são guardados em centavos (inteiro) para evitar erro de ponto flutuante.
// "349.90" (input type=number) -> 34990 centavos; vazio -> null (campo opcional)
export const cents = (value: string) =>
  value === "" ? null : Math.round(Number(value) * 100);

// Inteiro de um campo numérico; vazio vira 0 (ex.: estoque)
export const toInt = (value: string) => (value === "" ? 0 : Number(value));

// Campos comuns a todos os tipos (as imagens vêm como uma URL por linha;
// o checkbox marcado chega como "on"; selo vazio vira undefined)
export function baseFromForm(fd: FormData) {
  return {
    name: str(fd, "name"),
    brand: str(fd, "brand"),
    description: str(fd, "description"),
    categoryId: str(fd, "categoryId"),
    imageUrls: lines(str(fd, "imageUrls")),
    badge: str(fd, "badge") || undefined,
    isFeatured: fd.get("isFeatured") === "on",
  };
}

// 34990 (centavos) -> "349.90" para os campos de preço
export const reais = (cents: number | null) =>
  cents === null ? "" : (cents / 100).toFixed(2);

// Produto recém-salvo (nome, endereço na loja e id); usado no aviso de sucesso do cadastro
export type SavedProduct = { id: string; slug: string; name: string };

// Parte de texto do SKU: maiúsculas, sem acentos, separada por hífen
const skuPart = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Sugere um SKU legível a partir da marca, do nome e da variação
// (ex.: "ESSENCIA-EAU-PARFUM-NOIR-100ML"); acrescenta -2, -3... se já existir no formulário
export function suggestSku({
  brand,
  name,
  extra,
  taken,
}: {
  brand: string;
  name: string;
  extra: string[];
  taken: string[];
}) {
  const brandPart = skuPart(brand).split("-").filter(Boolean)[0] ?? "";
  const namePart = skuPart(name)
    .split("-")
    .filter((w) => w.length > 2)
    .slice(0, 3);
  const base =
    [brandPart, ...namePart, ...extra.map(skuPart).filter(Boolean)]
      .filter(Boolean)
      .join("-")
      .slice(0, 48)
      .replace(/-+$/, "") || "PRODUTO";

  const used = new Set(
    taken.map((s) => s.trim().toUpperCase()).filter(Boolean),
  );
  let sku = base;
  for (let n = 2; used.has(sku); n++) sku = `${base}-${n}`;
  return sku;
}

// ───────────── Dados iniciais para edição ─────────────

// Variação já salva (preços em centavos; volumeMl é de perfume, size/color são de roupa)
export type VariantInitial = {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  volumeMl: number | null;
  size: string | null;
  color: string | null;
};

// Dados atuais de um produto para pré-preencher a edição
export type BaseInitial = {
  name: string;
  brand: string;
  description: string;
  categoryId: string;
  badge: string | null;
  isFeatured: boolean;
  imageUrls: string[];
  variants: VariantInitial[];
};

export type PerfumeInitial = BaseInitial & {
  gender: string;
  concentration: string;
  olfactoryFamily: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
};

export type ClothingInitial = BaseInitial & {
  gender: string;
  material: string;
  fit: string;
  careInstructions: string | null;
};