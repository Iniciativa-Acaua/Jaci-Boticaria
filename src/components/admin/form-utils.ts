import type { ProductType } from "@/lib/domain/product-options";

export type CategoryOption = { id: string; name: string; type: ProductType };

export const str = (fd: FormData, key: string) =>
  String(fd.get(key) ?? "").trim();

// Vários inputs com o mesmo name viram uma lista, na ordem da tela
export const rows = (fd: FormData, key: string) =>
  fd.getAll(key).map((v) => String(v).trim());

export const csv = (value: string) =>
  value.split(",").map((s) => s.trim()).filter(Boolean);

export const lines = (value: string) =>
  value.split("\n").map((s) => s.trim()).filter(Boolean);

// "349.90" (input type=number) -> 34990 centavos
export const cents = (value: string) =>
  value === "" ? null : Math.round(Number(value) * 100);

export const toInt = (value: string) => (value === "" ? 0 : Number(value));

// Campos comuns a todos os tipos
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

// ───────────── Dados iniciais para edição ─────────────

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