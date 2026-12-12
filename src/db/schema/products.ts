import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { categories } from "./categories";
import { productTypeEnum } from "./enums";
import { createdAt, id, updatedAt } from "./helpers";

// Dados comuns a qualquer produto
export const products = pgTable(
  "products",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    description: text("description").notNull(),
    type: productTypeEnum("type").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    badge: text("badge"), // "Mais vendido"
    isFeatured: boolean("is_featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_type_active_idx").on(t.type, t.isActive),
    index("products_featured_idx").on(t.isFeatured),
  ],
);