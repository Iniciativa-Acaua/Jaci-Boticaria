import { pgTable, text } from "drizzle-orm/pg-core";
import { productTypeEnum } from "./enums";
import { id } from "./helpers";

// Categorias de produto (ex.: "Masculino", "Camisetas"), agrupadas por tipo.
// A categoria pertence a um tipo: o cadastro de perfume só lista categorias de perfume.
export const categories = pgTable("categories", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  type: productTypeEnum("type").notNull(),
});