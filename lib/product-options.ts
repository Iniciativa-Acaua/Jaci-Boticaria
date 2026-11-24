// Sem imports com "@/": o drizzle-kit lê este arquivo e não resolve aliases.

export const PRODUCT_TYPES = ["perfume", "roupa"] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const GENDER_VALUES = ["masculino", "feminino", "unissex"] as const;
export const GENDER_LABELS: Record<(typeof GENDER_VALUES)[number], string> = {
  masculino: "Masculino",
  feminino: "Feminino",
  unissex: "Unissex",
};

export const CONCENTRATION_VALUES = [
  "parfum",
  "eau_de_parfum",
  "eau_de_toilette",
  "eau_de_cologne",
] as const;
export const CONCENTRATION_LABELS: Record<
  (typeof CONCENTRATION_VALUES)[number],
  string
> = {
  parfum: "Parfum / Extrait",
  eau_de_parfum: "Eau de Parfum",
  eau_de_toilette: "Eau de Toilette",
  eau_de_cologne: "Eau de Cologne",
};

export const OLFACTORY_FAMILIES = [
  "Amadeirada",
  "Floral",
  "Cítrica",
  "Oriental",
  "Fougère",
  "Gourmand",
  "Aromática",
  "Aquática",
] as const;

export const FITS = ["Slim", "Regular", "Oversized", "Ajustada", "Solta"] as const;

export const COMMON_SIZES = ["PP", "P", "M", "G", "GG", "XG"] as const;