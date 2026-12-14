import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { concentrationEnum, genderEnum } from "./enums";
import { products } from "./products";

// Dados exclusivos de perfume (1 linha por produto do tipo "perfume").
// A chave primária é o próprio produto; apagado em cascata com ele.
export const perfumeDetails = pgTable("perfume_details", {
  productId: uuid("product_id")
    .primaryKey()
    .references(() => products.id, { onDelete: "cascade" }),
  gender: genderEnum("gender").notNull(),
  concentration: concentrationEnum("concentration").notNull(),
  olfactoryFamily: text("olfactory_family").notNull(),
  // Pirâmide olfativa: notas de topo, coração e fundo (listas de texto)
  topNotes: text("top_notes").array().notNull(),
  heartNotes: text("heart_notes").array().notNull(),
  baseNotes: text("base_notes").array().notNull(),
});