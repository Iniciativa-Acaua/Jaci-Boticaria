import { pgTable, text } from "drizzle-orm/pg-core";
import { roleEnum } from "./enums";
import { createdAt, id, updatedAt } from "./helpers";

export const users = pgTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  phone: text("phone"),
  cpf: text("cpf").unique(),
  role: roleEnum("role").notNull().default("customer"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});