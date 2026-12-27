import {
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  exists,
  gt,
  gte,
  ilike,
  inArray,
  isNotNull,
  lte,
  max,
  min,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  banners,
  categories,
  clothingDetails,
  perfumeDetails,
  productImages,
  products,
  productVariants,
  reviews,
} from "@/db/schema";
import { COMMON_SIZES, type ProductType } from "@/lib/domain/product-options";
import { variantLabel } from "@/lib/utils/format";
import {
  PAGE_SIZE,
  type CatalogFacets,
  type CatalogFilters,
} from "@/lib/domain/catalog-params";

export async function getActiveBanners() {
  return db
    .select()
    .from(banners)
    .where(eq(banners.isActive, true))
    .orderBy(banners.position);
}

// ───────────── Cards da home ─────────────

export type FeaturedProduct = {
  id: string;
  slug: string;
  name: string;
  type: ProductType;
  badge: string | null;
  image: string | null;
  price: number;
  compareAtPrice: number | null;
  rating: number | null;
  reviewCount: number;
  // Para adicionar direto ao carrinho
  variantId: string;
  variantLabel: string;
  variantCount: number;
  stock: number;
};

// Monta os dados do card (imagem, preço, nota, opções) para uma lista de produtos
export async function toCards(
  rows: (typeof products.$inferSelect)[],
): Promise<FeaturedProduct[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);

  const [images, variants, ratings] = await Promise.all([
    db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, ids))
      .orderBy(productImages.position),
    db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.productId, ids)),
    db
      .select({
        productId: reviews.productId,
        avg: avg(reviews.rating),
        count: count(),
      })
      .from(reviews)
      .where(inArray(reviews.productId, ids))
      .groupBy(reviews.productId),
  ]);

  return rows.flatMap((p) => {
    const own = variants.filter((v) => v.productId === p.id);
    // Mostra a opção mais barata que ainda tem estoque (ou a mais barata de todas)
    const pool = own.some((v) => v.stock > 0) ? own.filter((v) => v.stock > 0) : own;
    const cheapest = [...pool].sort((a, b) => a.price - b.price)[0];
    if (!cheapest) return []; // sem variação não dá para vender

    const rating = ratings.find((r) => r.productId === p.id);

    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      type: p.type,
      badge: p.badge,
      image: images.find((i) => i.productId === p.id)?.url ?? null,
      price: cheapest.price,
      compareAtPrice: cheapest.compareAtPrice,
      rating: rating?.avg ? Number(rating.avg) : null,
      reviewCount: rating?.count ?? 0,
      variantId: cheapest.id,
      variantLabel: variantLabel(cheapest),
      variantCount: own.length,
      stock: cheapest.stock,
    };
  });
}

export async function getFeaturedProducts(limit = 8): Promise<FeaturedProduct[]> {
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), eq(products.isFeatured, true)))
    .orderBy(desc(products.createdAt))
    .limit(limit);

  return toCards(rows);
}

// ───────────── Catálogo ─────────────

// Gênero fica em duas tabelas de detalhes (perfume e roupa)
const genderMatch = (genders: CatalogFilters["genders"]) =>
  or(
    exists(
      db
        .select({ one: sql`1` })
        .from(perfumeDetails)
        .where(
          and(
            eq(perfumeDetails.productId, products.id),
            inArray(perfumeDetails.gender, genders),
          ),
        ),
    ),
    exists(
      db
        .select({ one: sql`1` })
        .from(clothingDetails)
        .where(
          and(
            eq(clothingDetails.productId, products.id),
            inArray(clothingDetails.gender, genders),
          ),
        ),
    ),
  )!;

export async function getCatalog(f: CatalogFilters) {
  // Menor preço entre as opções de cada produto (usado para ordenar)
  const minPrice = db
    .select({
      productId: productVariants.productId,
      value: min(productVariants.price).as("min_price"),
    })
    .from(productVariants)
    .groupBy(productVariants.productId)
    .as("min_prices");

  const conditions: SQL[] = [eq(products.isActive, true)];

  if (f.type) conditions.push(eq(products.type, f.type));
  if (f.featured) conditions.push(eq(products.isFeatured, true));
  if (f.categories.length) conditions.push(inArray(categories.slug, f.categories));
  if (f.brands.length) conditions.push(inArray(products.brand, f.brands));
  if (f.genders.length) conditions.push(genderMatch(f.genders));

  // Cada palavra da busca precisa aparecer no nome ou na marca
  for (const word of (f.q ?? "").split(/\s+/).filter(Boolean)) {
    const term = `%${word.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(or(ilike(products.name, term), ilike(products.brand, term))!);
  }

  // Filtros de variação valem para a MESMA opção: "tamanho M, até R$ 200"
  // só aceita produtos que tenham uma opção M abaixo de R$ 200
  const variantConds: SQL[] = [eq(productVariants.productId, products.id)];
  if (f.inStock) variantConds.push(gt(productVariants.stock, 0));
  if (f.onSale)
    variantConds.push(sql`${productVariants.compareAtPrice} > ${productVariants.price}`);
  if (f.sizes.length) variantConds.push(inArray(productVariants.size, f.sizes));
  if (f.volumes.length) variantConds.push(inArray(productVariants.volumeMl, f.volumes));
  if (f.minPrice) variantConds.push(gte(productVariants.price, f.minPrice));
  if (f.maxPrice) variantConds.push(lte(productVariants.price, f.maxPrice));

  conditions.push(
    exists(
      db
        .select({ one: sql`1` })
        .from(productVariants)
        .where(and(...variantConds)),
    ),
  );

  const order = {
    novos: [desc(products.createdAt)],
    "menor-preco": [asc(minPrice.value), desc(products.createdAt)],
    "maior-preco": [desc(minPrice.value), desc(products.createdAt)],
    nome: [asc(products.name)],
  }[f.sort];

  const where = and(...conditions);

  const [rows, [{ value: total }]] = await Promise.all([
    db
      .select({ product: products })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .innerJoin(minPrice, eq(minPrice.productId, products.id))
      .where(where)
      .orderBy(...order)
      .limit(PAGE_SIZE)
      .offset((f.page - 1) * PAGE_SIZE),
    db
      .select({ value: count() })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(where),
  ]);

  return {
    items: await toCards(rows.map((r) => r.product)),
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

// Opções que aparecem na barra lateral (dependem do tipo escolhido)
export async function getCatalogFacets(type?: ProductType): Promise<CatalogFacets> {
  const base = and(
    eq(products.isActive, true),
    type ? eq(products.type, type) : undefined,
  );

  const [cats, brandRows, sizeRows, volumeRows, [range]] = await Promise.all([
    // Só categorias que têm produto ativo: categoria recém-criada não aparece vazia na loja
    db
      .select({ name: categories.name, slug: categories.slug })
      .from(categories)
      .where(
        and(
          type ? eq(categories.type, type) : undefined,
          exists(
            db
              .select({ one: sql`1` })
              .from(products)
              .where(
                and(
                  eq(products.categoryId, categories.id),
                  eq(products.isActive, true),
                ),
              ),
          ),
        ),
      )
      .orderBy(categories.name),
    db
      .selectDistinct({ brand: products.brand })
      .from(products)
      .where(base)
      .orderBy(products.brand),
    db
      .selectDistinct({ size: productVariants.size })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(base, isNotNull(productVariants.size))),
    db
      .selectDistinct({ volume: productVariants.volumeMl })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(base, isNotNull(productVariants.volumeMl)))
      .orderBy(productVariants.volumeMl),
    db
      .select({ min: min(productVariants.price), max: max(productVariants.price) })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(base),
  ]);

  // PP, P, M, G... na ordem natural; tamanhos fora da lista vão para o fim
  const rank = (s: string) => {
    const i = (COMMON_SIZES as readonly string[]).indexOf(s);
    return i === -1 ? 99 : i;
  };

  return {
    categories: cats,
    brands: brandRows.map((r) => r.brand),
    sizes: sizeRows
      .map((r) => r.size!)
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)),
    volumes: volumeRows.map((r) => r.volume!),
    priceRange:
      range?.min != null && range?.max != null
        ? { min: range.min, max: range.max }
        : null,
  };
}

// ───────────── Página do produto ─────────────

export async function getProductBySlug(slug: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);

  if (!product) return null;

  const [images, variants, perfumeRows, clothingRows, ratingRows] =
    await Promise.all([
      db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .orderBy(productImages.position),
      db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, product.id))
        .orderBy(productVariants.price),
      db
        .select()
        .from(perfumeDetails)
        .where(eq(perfumeDetails.productId, product.id))
        .limit(1),
      db
        .select()
        .from(clothingDetails)
        .where(eq(clothingDetails.productId, product.id))
        .limit(1),
      db
        .select({ avg: avg(reviews.rating), count: count() })
        .from(reviews)
        .where(eq(reviews.productId, product.id)),
    ]);

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    description: product.description,
    type: product.type,
    badge: product.badge,
    images: images.map((i) => ({ url: i.url, alt: i.alt })),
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
    perfume: perfumeRows[0] ?? null,
    clothing: clothingRows[0] ?? null,
    rating: ratingRows[0]?.avg ? Number(ratingRows[0].avg) : null,
    reviewCount: ratingRows[0]?.count ?? 0,
  };
}