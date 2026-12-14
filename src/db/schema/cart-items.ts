import { integer, pgTable, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { carts } from "./carts";
import { id } from "./helpers";
import { productVariants } from "./product-variants";

// Itens do carrinho: uma linha por variação (índice único carrinho + variação);
// apagados em cascata com o carrinho.
export const cartItems = pgTable(
  "cart_items",
  {
    id: id(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id),
    quantity: integer("quantity").notNull().default(1),
  },
  (t) => [uniqueIndex("cart_items_cart_variant_uq").on(t.cartId, t.variantId)],
);