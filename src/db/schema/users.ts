import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";
import { roleEnum, userStatusEnum } from "./enums";
import { createdAt, id, updatedAt } from "./helpers";

// Clientes e administradores da loja. Excluir um usuário apaga em cascata
// endereços, sessões, favoritos etc. (ver as tabelas filhas).
export const users = pgTable("users", {
  id: id(),
  number: integer("number")
    .notNull()
    .unique()
    .generatedAlwaysAsIdentity({ startWith: 1001 }), // o "#1001" da lista
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  // Nulo para contas sem senha local
  passwordHash: text("password_hash"),
  phone: text("phone"),
  cpf: text("cpf").unique(),
  role: roleEnum("role").notNull().default("customer"),
  status: userStatusEnum("status").notNull().default("active"),
  avatarUrl: text("avatar_url"),
  // Preferências de e-mail: promoções e atualizações de pedidos
  notifyPromotions: boolean("notify_promotions").notNull().default(true),
  notifyOrders: boolean("notify_orders").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});