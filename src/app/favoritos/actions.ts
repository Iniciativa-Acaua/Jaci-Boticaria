"use server";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { favorites } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

// Liga/desliga o favorito. Devolve o novo estado ou "login" se não estiver logado.
export async function toggleFavorite(
  productId: string,
): Promise<"added" | "removed" | "login"> {
  const user = await getCurrentUser();
  if (!user) return "login";

  const where = and(
    eq(favorites.userId, user.id),
    eq(favorites.productId, productId),
  );
  const [existing] = await db.select().from(favorites).where(where).limit(1);

  if (existing) {
    await db.delete(favorites).where(where);
    return "removed";
  }
  await db
    .insert(favorites)
    .values({ userId: user.id, productId })
    .onConflictDoNothing();
  return "added";
}
