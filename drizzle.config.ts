import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Mesma precedência do Next: .env.local sobrescreve .env
config({ path: [".env.local", ".env"], quiet: true });

export default defineConfig({
  schema: "./src/db/schema",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!,
  },
});