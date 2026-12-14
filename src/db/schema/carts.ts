import { pgTable, uuid } from "drizzle-orm/pg-core";
import { id, updatedAt } from "./helpers";
import { users } from "./users";

// Carrinho salvo no servidor: um por usuário (userId único); apagado em cascata com ele.
export const carts = pgTable("carts", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  updatedAt: updatedAt(),
});