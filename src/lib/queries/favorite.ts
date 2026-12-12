import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { favorites, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { toCards, type FeaturedProduct } from "@/lib/queries/catalog";

// IDs dos produtos favoritados (vazio se não estiver logado)
export async function getFavoriteIds(): Promise<string[]> {
  const user = await getCurrentUser();
  if (!user) return [];
  const rows = await db
    .select({ id: favorites.productId })
    .from(favorites)
    .where(eq(favorites.userId, user.id));
  return rows.map((r) => r.id);
}

export async function getFavoriteProducts(userId: string): Promise<FeaturedProduct[]> {
  const rows = await db
    .select({ p: products })
    .from(favorites)
    .innerJoin(products, eq(products.id, favorites.productId))
    .where(and(eq(favorites.userId, userId), eq(products.isActive, true)))
    .orderBy(desc(favorites.createdAt));

  return toCards(rows.map((r) => r.p));
}
