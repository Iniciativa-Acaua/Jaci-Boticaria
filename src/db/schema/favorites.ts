import { pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "./helpers";
import { products } from "./products";
import { users } from "./users";

// Lista de desejos: um favorito por par usuário/produto (chave composta); apagado em cascata com qualquer um.
export const favorites = pgTable(
  "favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })],
);