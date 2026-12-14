import { index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { id } from "./helpers";
import { orders } from "./orders";
import { productVariants } from "./product-variants";

// Itens de um pedido; apagados em cascata com o pedido. A variação não tem cascata,
// e nome/preço são snapshots, então o histórico não muda se o produto for alterado.
export const orderItems = pgTable(
  "order_items",
  {
    id: id(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id),
    // Cópia do nome e preço (unitPrice em centavos) na hora da compra
    name: text("name").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);