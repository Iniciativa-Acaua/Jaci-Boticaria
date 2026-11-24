import { pgTable, uuid } from "drizzle-orm/pg-core";
import { id, updatedAt } from "./helpers";
import { users } from "./users";

export const carts = pgTable("carts", {
  id: id(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  updatedAt: updatedAt(),
});