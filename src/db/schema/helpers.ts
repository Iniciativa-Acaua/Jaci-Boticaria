import { timestamp, uuid } from "drizzle-orm/pg-core";

// Colunas reutilizadas nas tabelas: chave UUID e timestamps de criação/atualização.
export const id = () => uuid("id").primaryKey().defaultRandom();

export const createdAt = () => timestamp("created_at").notNull().defaultNow();

// Renovado automaticamente pelo Drizzle a cada update feito pela aplicação.
export const updatedAt = () =>
  timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());