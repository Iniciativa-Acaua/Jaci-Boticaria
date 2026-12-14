import { boolean, index, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";
import { id } from "./helpers";
import { users } from "./users";

// Endereços de entrega do usuário (vários por conta; apagados em cascata com ele).
export const addresses = pgTable(
  "addresses",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Apelido opcional, ex.: "Casa", "Trabalho"
    label: text("label"),
    recipient: text("recipient").notNull(),
    zipCode: text("zip_code").notNull(),
    street: text("street").notNull(),
    number: text("number").notNull(),
    complement: text("complement"),
    neighborhood: text("neighborhood").notNull(),
    city: text("city").notNull(),
    // UF com 2 letras
    state: varchar("state", { length: 2 }).notNull(),
    isDefault: boolean("is_default").notNull().default(false),
  },
  (t) => [index("addresses_user_idx").on(t.userId)],
);