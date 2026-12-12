import { index, integer, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";
import { coupons } from "./coupons";
import { orderStatusEnum, paymentMethodEnum } from "./enums";
import { createdAt, id, updatedAt } from "./helpers";
import { users } from "./users";

export const orders = pgTable(
  "orders",
  {
    id: id(),
    number: integer("number").notNull().unique().generatedAlwaysAsIdentity(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    status: orderStatusEnum("status").notNull().default("pending"),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),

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