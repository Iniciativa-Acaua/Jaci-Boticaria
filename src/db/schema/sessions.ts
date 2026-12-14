import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt } from "./helpers";
import { users } from "./users";

// Sessões de login. O cookie guarda o código; aqui fica só o hash dele.
// Removidas em cascata junto com o usuário; sessões expiradas são ignoradas por expiresAt.
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // hash do código que fica no cookie
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);