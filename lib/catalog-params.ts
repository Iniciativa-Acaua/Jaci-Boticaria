import {
  GENDER_VALUES,
  PRODUCT_TYPES,
  type ProductType,
} from "./product-options";

export type SearchParams = Record<string, string | string[] | undefined>;
export type Gender = (typeof GENDER_VALUES)[number];

export const SORTS = [
  { value: "novos", label: "Mais novos" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "nome", label: "Nome (A–Z)" },
] as const;
export type CatalogSort = (typeof SORTS)[number]["value"];

export const PAGE_SIZE = 12;

export type CatalogFilters = {
  q?: string;
  type?: ProductType;
  featured: boolean;
  onSale: boolean;
  inStock: boolean;
  categories: string[]; // slugs
  brands: string[];
  genders: Gender[];
  sizes: string[];
  volumes: number[];
  minPrice?: number; // centavos
  maxPrice?: number; // centavos
  sort: CatalogSort;
  page: number;
};

export type CatalogFacets = {
  categories: { name: string; slug: string }[];
  brands: string[];
  sizes: string[];
  volumes: number[];
  priceRange: { min: number; max: number } | null; // centavos
};

const one = (v: string | string[] | undefined) =>
  Array.isArray(v) ? v[0] : v;

const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? [v] : [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 30);

// "99,90" ou "99.90" (reais) -> 9990 centavos
const toCents = (v: string | string[] | undefined) => {
  const n = Number(String(one(v) ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : undefined;
};

export function parseFilters(sp: SearchParams): CatalogFilters {
  const tipo = one(sp.tipo);

  return {
    q: one(sp.q)?.trim().slice(0, 80) || undefined,
    type: PRODUCT_TYPES.find((t) => t === tipo),
    featured: one(sp.destaques) === "1",
    onSale: one(sp.promo) === "1",
    inStock: one(sp.estoque) === "1",
    categories: list(sp.categoria),
    brands: list(sp.marca),
    genders: list(sp.genero).filter((g): g is Gender =>
      (GENDER_VALUES as readonly string[]).includes(g),
    ),
    sizes: list(sp.tamanho),
    volumes: list(sp.volume)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
    minPrice: toCents(sp.min),
    maxPrice: toCents(sp.max),
    sort: SORTS.find((s) => s.value === one(sp.ordenar))?.value ?? "novos",
    page: Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1),
  };
}