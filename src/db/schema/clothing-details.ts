import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { genderEnum } from "./enums";
import { products } from "./products";

// Dados exclusivos de roupa (1 linha por produto do tipo "roupa").
// A chave primária é o próprio produto; apagado em cascata com ele.
export const clothingDetails = pgTable("clothing_details", {
  productId: uuid("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  gender: genderEnum("gender").notNull(),
  material: text("material").notNull(),
  // Caimento/modelagem, ex.: "slim", "oversized"
  fit: text("fit").notNull(),
  careInstructions: text("care_instructions"),
});