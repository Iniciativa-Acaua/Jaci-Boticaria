import { boolean, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { id } from "./helpers";

export const coupons = pgTable("coupons", {
  id: id(),
  code: text("code").notNull().unique(),
  percentOff: integer("percent_off"), // 10 = 10%
  amountOff: integer("amount_off"), // centavos
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
});