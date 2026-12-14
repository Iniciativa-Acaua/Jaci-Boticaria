import { index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id } from "./helpers";
import { products } from "./products";

// Galeria de imagens do produto; apagadas em cascata com ele.
export const productImages = pgTable(
  "product_images",
  {
    id: id(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt"),
    // Ordem de exibição (menor primeiro)
    position: integer("position").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);