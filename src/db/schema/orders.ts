import { index, integer, jsonb, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";
import type { PaymentMeta } from "../../lib/domain/checkout";
import { coupons } from "./coupons";
import { orderStatusEnum, paymentMethodEnum } from "./enums";
import { createdAt, id, updatedAt } from "./helpers";
import { users } from "./users";

// Pedidos. Valores em CENTAVOS; total = subtotal + frete - desconto.
// O endereço de entrega é copiado para o pedido (ship_*), então editar ou apagar
// o endereço do cliente não altera pedidos antigos. Usuário e cupom não têm cascata.
export const orders = pgTable(
  "orders",
  {
    id: id(),
    // Número sequencial amigável do pedido (identidade gerada pelo banco)
    number: integer("number").notNull().unique().generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    status: orderStatusEnum("status").notNull().default("pending"),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    // Dados do pagamento (código Pix, linha do boleto, cartão mascarado etc.)
    paymentMeta: jsonb("payment_meta").$type<PaymentMeta>(),

    subtotal: integer("subtotal").notNull(),
    shipping: integer("shipping").notNull().default(0),
    discount: integer("discount").notNull().default(0),
    total: integer("total").notNull(),
    couponId: uuid("coupon_id").references(() => coupons.id),

    // Endereço copiado no momento da compra
    shipRecipient: text("ship_recipient").notNull(),
    shipZipCode: text("ship_zip_code").notNull(),
    shipStreet: text("ship_street").notNull(),
    shipNumber: text("ship_number").notNull(),
    shipComplement: text("ship_complement"),
    shipNeighborhood: text("ship_neighborhood").notNull(),
    shipCity: text("ship_city").notNull(),
    shipState: varchar("ship_state", { length: 2 }).notNull(),

    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_user_idx").on(t.userId),
    index("orders_status_idx").on(t.status),
  ],
);