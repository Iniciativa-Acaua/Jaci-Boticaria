import { z } from "zod";
import { PRODUCT_TYPES } from "@/lib/domain/product-options";

// Esquema zod da categoria: nome curto e tipo (perfume ou roupa)
export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe o nome da categoria")
    .max(40, "Nome muito longo (máximo 40 caracteres)"),
  type: z.enum(PRODUCT_TYPES),
});
