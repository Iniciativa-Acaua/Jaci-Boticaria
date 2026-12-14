import { z } from "zod";
import { CONCENTRATION_VALUES, GENDER_VALUES } from "@/lib/domain/product-options";

// Esquemas zod do cadastro de produto, um por tipo (perfume e roupa), unidos por "type".
// Preços e estoque são inteiros; preços sempre em centavos.

// Campos comuns a todos os tipos de produto
const baseFields = {
  name: z.string().trim().min(3, "Informe o nome do produto"),
  brand: z.string().trim().min(2, "Informe a marca"),
  description: z
    .string()
    .trim()
    .min(10, "Descreva o produto (mínimo 10 caracteres)"),
  categoryId: z.string().uuid("Selecione a categoria"),
  imageUrls: z
    .array(z.string().url("Uma das URLs de imagem é inválida"))
    .min(1, "Adicione ao menos uma imagem"),
  badge: z.string().trim().optional(),
  isFeatured: z.boolean(),
};

// Campos comuns a toda variação (SKU, preços em centavos e estoque)
const variantBase = {
  id: z.string().uuid().optional(), // só existe ao editar
  sku: z.string().trim().min(2, "Preencha o SKU de todas as variações"),
  price: z.number().int().positive("Informe o preço de todas as variações"),
  compareAtPrice: z.number().int().positive().nullable(),
  stock: z.number().int().min(0, "O estoque não pode ser negativo"),
};

// Regra de promoção: o preço "de" (compareAtPrice), quando existe, deve ser maior que o de venda
const priceCheck = (v: { price: number; compareAtPrice: number | null }) =>
  v.compareAtPrice === null || v.compareAtPrice > v.price;
const priceCheckMsg = 'O preço "de" precisa ser maior que o preço de venda';

// Lista de notas olfativas (topo/coração/fundo); exige ao menos uma nota não vazia
const notes = (label: string) =>
  z
    .array(z.string().trim().min(1))
    .min(1, `Informe ao menos uma nota de ${label}`);

// Perfume: cada variação é um volume em ml
export const perfumeSchema = z.object({
  type: z.literal("perfume"),
  ...baseFields,
  gender: z.enum(GENDER_VALUES, "Selecione o gênero"),
  concentration: z.enum(CONCENTRATION_VALUES, "Selecione a concentração"),
  olfactoryFamily: z.string().trim().min(2, "Selecione a família olfativa"),
  topNotes: notes("topo"),
  heartNotes: notes("coração"),
  baseNotes: notes("fundo"),
  variants: z
    .array(
      z
        .object({
          ...variantBase,
          volumeMl: z.number().int().positive("Informe o volume (ml)"),
        })
        .refine(priceCheck, priceCheckMsg),
    )
    .min(1, "Adicione ao menos um volume"),
});

// Roupa: cada variação é uma combinação de tamanho e cor
export const clothingSchema = z.object({
  type: z.literal("roupa"),
  ...baseFields,
  gender: z.enum(GENDER_VALUES, "Selecione o público"),
  material: z.string().trim().min(2, "Informe o material"),
  fit: z.string().trim().min(2, "Selecione a modelagem"),
  careInstructions: z.string().trim().optional(),
  variants: z
    .array(
      z
        .object({
          ...variantBase,
          size: z.string().trim().min(1, "Informe o tamanho de todas as variações"),
          color: z.string().trim().min(2, "Informe a cor de todas as variações"),
        })
        .refine(priceCheck, priceCheckMsg),
    )
    .min(1, "Adicione ao menos uma variação"),
});

// União discriminada pelo campo "type": valida conforme o tipo do produto
export const productSchema = z.discriminatedUnion("type", [
  perfumeSchema,
  clothingSchema,
]);

export type ProductInput = z.infer<typeof productSchema>;