import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

// Conexão com o Postgres do Neon via pool WebSocket; exporta o cliente Drizzle (`db`) tipado com o schema.

// O driver do Neon fala por WebSocket; no Node é preciso informar a implementação
neonConfig.webSocketConstructor = ws;

// Reaproveita o pool no hot reload do "npm run dev"
const globalForDb = globalThis as unknown as { pool?: Pool };

const pool =
  globalForDb.pool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle(pool, { schema });