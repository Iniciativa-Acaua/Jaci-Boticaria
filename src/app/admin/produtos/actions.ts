"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  categories,
  clothingDetails,
  perfumeDetails,
  productImages,
  products,
  productVariants,
} from "@/db/schema";
import { isUuid } from "@/lib/queries/admin";
import { getCurrentUser } from "@/lib/auth/session";
import { slugify } from "@/lib/utils/slug";
import { productSchema } from "@/lib/validators/product";

export type CreateProductResult =
  | { ok: true; slug: string; id: string }
  | { ok: false; error: string };

export type ActionResult = { ok: true } | { ok: false; error: string };

const FORBIDDEN = "Você não tem permissão para fazer isso";

async function isAdmin() {
  const user = await getCurrentUser();
  return user?.role === "admin";
}

function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

// Atualiza as páginas que mostram produtos
function refreshStore(slug?: string) {
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/admin/produtos");
  if (slug) revalidatePath(`/produto/${slug}`);
}

async function uniqueSlug(base: string) {
  const [exists] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, base))
    .limit(1);
  return exists ? `${base}-${Date.now().toString(36).slice(-4)}` : base;
}

// A categoria precisa ser do mesmo tipo do produto
async function categoryMatches(categoryId: string, type: string) {
  const [category] = await db
    .select({ type: categories.type })
    .from(categories)
    .where(eq(categories.id, categoryId));
  return category?.type === type;
}

// ───────────── Criar ─────────────

export async function createProduct(
  input: unknown,
): Promise<CreateProductResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos",
    };
  }
  const data = parsed.data;

  if (!(await categoryMatches(data.categoryId, data.type))) {
    return { ok: false, error: "Categoria inválida para este tipo de produto" };
  }

  try {
    const slug = await uniqueSlug(slugify(`${data.brand} ${data.name}`));
    let productId = "";

    await db.transaction(async (tx) => {
      const [product] = await tx
        .insert(products)
        .values({
          slug,
          name: data.name,
          brand: data.brand,
          description: data.description,
          type: data.type,
          categoryId: data.categoryId,
          badge: data.badge || null,
          isFeatured: data.isFeatured,
        })
        .returning({ id: products.id });
      productId = product.id;

      await tx.insert(productImages).values(
        data.imageUrls.map((url, position) => ({
          productId: product.id,
          url,
          alt: data.name,
          position,
        })),
      );

      if (data.type === "perfume") {
        await tx.insert(perfumeDetails).values({
          productId: product.id,
          gender: data.gender,
          concentration: data.concentration,
          olfactoryFamily: data.olfactoryFamily,
          topNotes: data.topNotes,
          heartNotes: data.heartNotes,
          baseNotes: data.baseNotes,
        });

        await tx.insert(productVariants).values(
          data.variants.map((v) => ({
            productId: product.id,
            sku: v.sku,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            stock: v.stock,
            volumeMl: v.volumeMl,
          })),
        );
      } else {
        await tx.insert(clothingDetails).values({
          productId: product.id,
          gender: data.gender,
          material: data.material,
          fit: data.fit,
          careInstructions: data.careInstructions || null,
        });

        await tx.insert(productVariants).values(
          data.variants.map((v) => ({
            productId: product.id,
            sku: v.sku,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            stock: v.stock,
            size: v.size,
            color: v.color,
          })),
        );
      }
    });

    refreshStore(slug);
    return { ok: true, slug, id: productId };
  } catch (e) {
    if (pgCode(e) === "23505") {
      return { ok: false, error: "Já existe uma variação com esse SKU" };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível salvar o produto" };
  }
}

// ───────────── Editar ─────────────

export async function updateProduct(
  productId: string,
  input: unknown,
): Promise<CreateProductResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(productId)) return { ok: false, error: "Produto inválido" };

  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos",
    };
  }
  const data = parsed.data;

  const [current] = await db
    .select({ slug: products.slug, type: products.type })
    .from(products)
    .where(eq(products.id, productId));

  if (!current) return { ok: false, error: "Produto não encontrado" };
  if (current.type !== data.type) {
    return { ok: false, error: "Não é possível mudar o tipo de um produto" };
  }
  if (!(await categoryMatches(data.categoryId, data.type))) {
    return { ok: false, error: "Categoria inválida para este tipo de produto" };
  }

  // Mesma lista de campos para os dois tipos; só um deles é preenchido
  const variantRows =
    data.type === "perfume"
      ? data.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          stock: v.stock,
          volumeMl: v.volumeMl,
          size: null,
          color: null,
        }))
      : data.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          stock: v.stock,
          volumeMl: null,
          size: v.size,
          color: v.color,
        }));

  try {
    await db.transaction(async (tx) => {
      // O endereço (slug) não muda, para os links da loja continuarem valendo
      await tx
        .update(products)
        .set({
          name: data.name,
          brand: data.brand,
          description: data.description,
          categoryId: data.categoryId,
          badge: data.badge || null,
          isFeatured: data.isFeatured,
        })
        .where(eq(products.id, productId));

      if (data.type === "perfume") {
        await tx
          .update(perfumeDetails)
          .set({
            gender: data.gender,
            concentration: data.concentration,
            olfactoryFamily: data.olfactoryFamily,
            topNotes: data.topNotes,
            heartNotes: data.heartNotes,
            baseNotes: data.baseNotes,
          })
          .where(eq(perfumeDetails.productId, productId));
      } else {
        await tx
          .update(clothingDetails)
          .set({
            gender: data.gender,
            material: data.material,
            fit: data.fit,
            careInstructions: data.careInstructions || null,
          })
          .where(eq(clothingDetails.productId, productId));
      }

      // Imagens: apaga e grava de novo na ordem informada
      await tx.delete(productImages).where(eq(productImages.productId, productId));
      await tx.insert(productImages).values(
        data.imageUrls.map((url, position) => ({
          productId,
          url,
          alt: data.name,
          position,
        })),
      );

      // Variações: atualiza as que têm id, cria as novas e remove as que sumiram
      const existing = await tx
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(eq(productVariants.productId, productId));

      const existingIds = new Set(existing.map((v) => v.id));
      const keptIds = new Set(variantRows.flatMap((v) => (v.id ? [v.id] : [])));

      for (const id of keptIds) {
        if (!existingIds.has(id)) throw new Error("INVALID_VARIANT");
      }

      const removed = [...existingIds].filter((id) => !keptIds.has(id));
      if (removed.length) {
        await tx.delete(productVariants).where(inArray(productVariants.id, removed));
      }

      for (const { id, ...values } of variantRows) {
        if (id) {
          await tx
            .update(productVariants)
            .set(values)
            .where(eq(productVariants.id, id));
        } else {
          await tx.insert(productVariants).values({ productId, ...values });
        }
      }
    });

    refreshStore(current.slug);
    return { ok: true, slug: current.slug, id: productId };
  } catch (e) {
    const code = pgCode(e);
    if (code === "23505") {
      return { ok: false, error: "Já existe uma variação com esse SKU" };
    }
    if (code === "23503") {
      return {
        ok: false,
        error:
          "Uma opção removida já está em pedidos ou carrinhos. Em vez de removê-la, zere o estoque dela.",
      };
    }
    if (e instanceof Error && e.message === "INVALID_VARIANT") {
      return { ok: false, error: "Variação inválida. Recarregue a página e tente de novo." };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível salvar as alterações" };
  }
}

// ───────────── Ativar, destacar e excluir ─────────────

export async function toggleProductActive(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Produto inválido" };

  const [row] = await db
    .update(products)
    .set({ isActive: sql`NOT ${products.isActive}` })
    .where(eq(products.id, id))
    .returning({ slug: products.slug });

  if (!row) return { ok: false, error: "Produto não encontrado" };
  refreshStore(row.slug);
  return { ok: true };
}

export async function toggleProductFeatured(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Produto inválido" };

  const [row] = await db
    .update(products)
    .set({ isFeatured: sql`NOT ${products.isFeatured}` })
    .where(eq(products.id, id))
    .returning({ slug: products.slug });

  if (!row) return { ok: false, error: "Produto não encontrado" };
  refreshStore(row.slug);
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Produto inválido" };

  try {
    const [row] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ slug: products.slug });

    if (!row) return { ok: false, error: "Produto não encontrado" };
    refreshStore(row.slug);
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23503") {
      return {
        ok: false,
        error:
          "Este produto já aparece em pedidos ou carrinhos e não pode ser excluído. Desative-o para tirá-lo da loja.",
      };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível excluir o produto" };
  }
}