import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./helpers";
import { users } from "./users";

// Mensagens do formulário de contato, lidas no admin (isRead controla o "não lida").
export const contactMessages = pgTable(
  "contact_messages",
  {
    id: id(),
    // Opcional (visitante sem conta); ao excluir o usuário a mensagem fica, com userId nulo
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("contact_messages_read_idx").on(t.isRead, t.createdAt)],
);