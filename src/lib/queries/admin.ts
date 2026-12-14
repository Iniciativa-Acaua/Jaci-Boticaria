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
  perfumeDetails,
  productImages,
  products,
  productVariants,
} from "@/db/schema";
import type {
  PerfumeInitial,
  ClothingInitial,
} from "@/components/admin/form-utils";
import { requireAdmin } from "@/lib/auth/guard";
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
  page: number;
}) {
  await requireAdmin();

  const conditions: SQL[] = [];
  if (opts.type) conditions.push(eq(products.type, opts.type));
  if (opts.status === "ativos") conditions.push(eq(products.isActive, true));
  if (opts.status === "inativos") conditions.push(eq(products.isActive, false));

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