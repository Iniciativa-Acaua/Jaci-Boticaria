import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { users } from "./schema";

// Promove uma conta existente a administrador. Rodar: npm run db:admin -- email@exemplo.com
// A conta precisa ter sido criada antes, em /cadastrar.

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();

  if (!email) {
    console.error("Uso: npm run db:admin -- seu@email.com");
    process.exit(1);
  }

  const updated = await db
    .update(users)
    .set({ role: "admin" })
    .where(eq(users.email, email))
    .returning({ id: users.id });

  if (updated.length === 0) {
    console.error("Nenhuma conta com esse e-mail. Crie a conta em /cadastrar primeiro.");
    process.exit(1);
  }

  console.log(`${email} agora é administrador.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});