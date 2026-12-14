import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { categories } from "./categories";
import { productTypeEnum } from "./enums";
import { createdAt, id, updatedAt } from "./helpers";

// Dados comuns a qualquer produto. Detalhes específicos ficam em perfume_details/clothing_details;
// preço e estoque ficam nas variações (product_variants).
// A categoria não tem cascata: não dá para apagar uma categoria que ainda tem produtos.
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
    // Destaque na home; isActive = false esconde o produto da loja sem apagá-lo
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