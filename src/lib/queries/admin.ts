import "server-only";
import {
  and,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  min,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  clothingDetails,
  contactMessages,
  coupons,
  newsletterSubscribers,
  orders,
  perfumeDetails,
  productImages,
  products,
  productVariants,
  users,
} from "@/db/schema";
import type {
  PerfumeInitial,
  ClothingInitial,
} from "@/components/admin/form-utils";
import { requireAdmin } from "@/lib/auth/guard";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/domain/checkout";
import type { ProductType } from "@/lib/domain/product-options";

export const ADMIN_PAGE_SIZE = 15;

export const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

// ───────────── Lista ─────────────

export type AdminProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  type: ProductType;
  categoryName: string;
  isActive: boolean;
  isFeatured: boolean;
  image: string | null;
  minPrice: number | null;
  totalStock: number;
  variantCount: number;
};

export async function getAdminProducts(opts: {
  q?: string;
  type?: ProductType;
  status?: "ativos" | "inativos";
  categoryId?: string;
  page: number;
}) {
  await requireAdmin();

  const conditions: SQL[] = [];
  if (opts.type) conditions.push(eq(products.type, opts.type));
  if (opts.status === "ativos") conditions.push(eq(products.isActive, true));
  if (opts.status === "inativos") conditions.push(eq(products.isActive, false));
  if (opts.categoryId) conditions.push(eq(products.categoryId, opts.categoryId));

  // Cada palavra precisa aparecer no nome, na marca ou em algum SKU
  for (const word of (opts.q ?? "").split(/\s+/).filter(Boolean)) {
    const term = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(products.name, term),
        ilike(products.brand, term),
        exists(
          db
            .select({ one: sql`1` })
            .from(productVariants)
            .where(
              and(
                eq(productVariants.productId, products.id),
                ilike(productVariants.sku, term),
              ),
            ),
        ),
      )!,
    );
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [{ value: total }]] = await Promise.all([
    db
      .select({ product: products, categoryName: categories.name })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(where)
      .orderBy(desc(products.createdAt))
      .limit(ADMIN_PAGE_SIZE)
      .offset((opts.page - 1) * ADMIN_PAGE_SIZE),
    db.select({ value: count() }).from(products).where(where),
  ]);

  const ids = rows.map((r) => r.product.id);

  const [images, stats] = ids.length
    ? await Promise.all([
        db
          .select({ productId: productImages.productId, url: productImages.url })
          .from(productImages)
          .where(inArray(productImages.productId, ids))
          .orderBy(productImages.position),
        db
          .select({
            productId: productVariants.productId,
            minPrice: min(productVariants.price),
            stock: sum(productVariants.stock),
            variants: count(),
          })
          .from(productVariants)
          .where(inArray(productVariants.productId, ids))
          .groupBy(productVariants.productId),
      ])
    : [[], []];

  const items: AdminProductRow[] = rows.map(({ product: p, categoryName }) => {
    const stat = stats.find((s) => s.productId === p.id);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      type: p.type,
      categoryName,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      image: images.find((i) => i.productId === p.id)?.url ?? null,
      minPrice: stat?.minPrice ?? null,
      totalStock: Number(stat?.stock ?? 0),
      variantCount: stat?.variants ?? 0,
    };
  });

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
  };
}

// ───────────── Edição ─────────────

export type EditableProduct =
  | ({ type: "perfume"; slug: string } & PerfumeInitial)
  | ({ type: "roupa"; slug: string } & ClothingInitial);

export async function getProductForEdit(id: string): Promise<EditableProduct | null> {
  await requireAdmin();

  const [product] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!product) return null;

  const [images, variants, perfumeRows, clothingRows] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(productImages.position),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(productVariants.price),
    db.select().from(perfumeDetails).where(eq(perfumeDetails.productId, id)).limit(1),
    db.select().from(clothingDetails).where(eq(clothingDetails.productId, id)).limit(1),
  ]);

  const base = {
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    description: product.description,
    categoryId: product.categoryId,
    badge: product.badge,
    isFeatured: product.isFeatured,
    imageUrls: images.map((i) => i.url),
    variants: variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      price: v.price,
      compareAtPrice: v.compareAtPrice,
      stock: v.stock,
      volumeMl: v.volumeMl,
      size: v.size,
      color: v.color,
    })),
  };

  if (product.type === "perfume") {
    const d = perfumeRows[0];
    if (!d) return null;
    return {
      type: "perfume",
      ...base,
      gender: d.gender,
      concentration: d.concentration,
      olfactoryFamily: d.olfactoryFamily,
      topNotes: d.topNotes,
      heartNotes: d.heartNotes,
      baseNotes: d.baseNotes,
    };
  }

  const d = clothingRows[0];
  if (!d) return null;
  return {
    type: "roupa",
    ...base,
    gender: d.gender,
    material: d.material,
    fit: d.fit,
    careInstructions: d.careInstructions,
  };
}

export async function getAdminCategories(type: ProductType) {
  await requireAdmin();
  return db
    .select({ id: categories.id, name: categories.name, type: categories.type })
    .from(categories)
    .where(eq(categories.type, type))
    .orderBy(categories.name);
}

export type AdminCategoryRow = {
  id: string;
  name: string;
  slug: string;
  type: ProductType;
  productCount: number;
};

// Todas as categorias com a quantidade de produtos em cada uma (tela de categorias e filtro de produtos)
export async function getAdminCategoriesOverview(): Promise<AdminCategoryRow[]> {
  await requireAdmin();
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      type: categories.type,
      productCount: count(products.id),
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(categories.type, categories.name);

  return rows.map((r) => ({ ...r, productCount: Number(r.productCount) }));
}

// ───────────── Dashboard ─────────────

export type AdminDashboard = {
  orders: Record<OrderStatus, number> & { total: number };
  revenueCents: number;
  products: { total: number; active: number };
  coupons: { active: number };
  users: { total: number };
  messages: { total: number; unread: number };
  newsletter: { total: number };
  recentOrders: {
    id: string;
    number: number;
    status: OrderStatus;
    total: number;
    createdAt: string;
    customerName: string;
  }[];
};

export async function getAdminDashboard(): Promise<AdminDashboard> {
  await requireAdmin();

  const [
    orderStats,
    [revenue],
    [productStats],
    [couponStats],
    [userStats],
    [messageStats],
    [newsletterStats],
    recent,
  ] = await Promise.all([
    db
      .select({ status: orders.status, value: count() })
      .from(orders)
      .groupBy(orders.status),
    db
      .select({
        value: sql<number>`coalesce(sum(${orders.total}), 0)`.mapWith(Number),
      })
      .from(orders)
      .where(inArray(orders.status, ["paid", "shipped", "delivered"])),
    db
      .select({
        total: count(),
        active: sql<number>`count(*) FILTER (WHERE ${products.isActive} = true)`.mapWith(Number),
      })
      .from(products),
    db
      .select({
        active:
          sql<number>`count(*) FILTER (WHERE ${coupons.isActive} = true AND (${coupons.expiresAt} IS NULL OR ${coupons.expiresAt} > now()) AND (${coupons.maxUses} IS NULL OR ${coupons.usesCount} < ${coupons.maxUses}))`.mapWith(
            Number,
          ),
      })
      .from(coupons),
    db.select({ total: count() }).from(users),
    db
      .select({
        total: count(),
        unread:
          sql<number>`count(*) FILTER (WHERE ${contactMessages.isRead} = false)`.mapWith(Number),
      })
      .from(contactMessages),
    db.select({ total: count() }).from(newsletterSubscribers),
    db
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        total: orders.total,
        createdAt: orders.createdAt,
        customerName: users.name,
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .orderBy(desc(orders.createdAt), desc(orders.number))
      .limit(5),
  ]);

  const counts = Object.fromEntries(
    ORDER_STATUSES.map((s) => [s, 0]),
  ) as Record<OrderStatus, number>;
  for (const s of orderStats) counts[s.status] = Number(s.value);

  return {
    orders: {
      ...counts,
      total: ORDER_STATUSES.reduce((acc, s) => acc + counts[s], 0),
    },
    revenueCents: revenue?.value ?? 0,
    products: { total: productStats?.total ?? 0, active: productStats?.active ?? 0 },
    coupons: { active: couponStats?.active ?? 0 },
    users: { total: userStats?.total ?? 0 },
    messages: {
      total: messageStats?.total ?? 0,
      unread: messageStats?.unread ?? 0,
    },
    newsletter: { total: newsletterStats?.total ?? 0 },
    recentOrders: recent.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}