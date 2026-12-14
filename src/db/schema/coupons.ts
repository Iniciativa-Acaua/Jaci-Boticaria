import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createdAt, id } from "./helpers";

// Cupons de desconto. Cada cupom tem desconto percentual OU em valor fixo, nunca os dois
// (check coupons_one_discount); o percentual vai de 1 a 100.
export const coupons = pgTable(
  "coupons",
  {
    id: id(),
    code: text("code").notNull().unique(),
    percentOff: integer("percent_off"), // 10 = 10%
    amountOff: integer("amount_off"), // centavos
    maxUses: integer("max_uses"), // null = ilimitado
    // Quantas vezes já foi usado (comparar com maxUses)
    usesCount: integer("uses_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    // Nulo = sem validade
    expiresAt: timestamp("expires_at"),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "coupons_one_discount",
      sql`(${t.percentOff} IS NOT NULL) <> (${t.amountOff} IS NOT NULL)`,
    ),
    check(
      "coupons_percent_range",
      sql`${t.percentOff} IS NULL OR ${t.percentOff} BETWEEN 1 AND 100`,
    ),
  ],
);