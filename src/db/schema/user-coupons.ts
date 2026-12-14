import { pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { coupons } from "./coupons";
import { createdAt } from "./helpers";
import { users } from "./users";

// Cupons que o cliente adicionou à sua carteira (chave composta usuário/cupom);
// apagado em cascata com o usuário ou o cupom.
export const userCoupons = pgTable(
  "user_coupons",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    couponId: uuid("coupon_id")
      .notNull()
      .references(() => coupons.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.couponId] })],
);