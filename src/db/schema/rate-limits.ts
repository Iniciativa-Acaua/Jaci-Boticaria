import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

// Contadores de limite de tentativas (login, cadastro, cupom, checkout etc.).
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});
