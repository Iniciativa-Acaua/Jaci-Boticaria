import { index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id } from "./helpers";
import { products } from "./products";

// Cada opção vendável (perfume 50ml/100ml, camiseta M/Preto...).
// Preços em CENTAVOS: 34990 = R$ 349,90.
// Preço e estoque ficam aqui, não no produto. Apagadas em cascata com o produto;
// itens de carrinho e pedido apontam para cá sem cascata (protege o histórico).
// Perfume usa volumeMl; roupa usa size e color.
export const productVariants = pgTable(
  "product_variants",
  {
    id: id(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"), // preço "de"
    stock: integer("stock").notNull().default(0),
    volumeMl: integer("volume_ml"), // perfume
    size: text("size"), // roupa
    color: text("color"), // roupa
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);