"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { favorites, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { UUID_RE } from "@/lib/validators/checkout";

// Server action de favoritos: usada pelo botão de coração dos cartões e da página de produto.

// Liga/desliga o favorito. Devolve o novo estado ou "login" se não estiver logado.
// Recebe o id do produto; o usuário vem da sessão (nunca do cliente).
export async function toggleFavorite(
  productId: string,
): Promise<"added" | "removed" | "login"> {
  const user = await getCurrentUser();
  // Sem sessão: o cliente deve redirecionar para o login.
  if (!user) return "login";
  if (typeof productId !== "string" || !UUID_RE.test(productId)) return "removed";

  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) return "removed";

  const where = and(
    eq(favorites.userId, user.id),
    eq(favorites.productId, productId),
  );
  const [existing] = await db.select().from(favorites).where(where).limit(1);

  // Já favoritado: remove (alterna o estado).
  if (existing) {
    await db.delete(favorites).where(where);
    return "removed";
  }
  // onConflictDoNothing protege contra cliques duplicados simultâneos.
  await db
    .insert(favorites)
    .values({ userId: user.id, productId })
    .onConflictDoNothing();
  return "added";
}
