"use server";

import { and, count, eq, ilike, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import type { ProductType } from "@/lib/domain/product-options";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/queries/admin";
import { slugify } from "@/lib/utils/slug";
import { categorySchema } from "@/lib/validators/category";

export type CategoryResult =
  | {
      ok: true;
      category: { id: string; name: string; slug: string; type: ProductType };
    }
  | { ok: false; error: string };

export type ActionResult = { ok: true } | { ok: false; error: string };

const FORBIDDEN = "Você não tem permissão para fazer isso";
const DUPLICATE = "Já existe uma categoria com esse nome";

async function isAdmin() {
  const user = await getCurrentUser();
  return user?.role === "admin";
}

function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

// Atualiza as páginas que mostram categorias (loja, admin e cadastro de produto)
function refreshCategories() {
  revalidatePath("/");
  revalidatePath("/catalogo");
  revalidatePath("/admin/categorias");
  revalidatePath("/admin/produtos");
  revalidatePath("/admin/produtos/novo");
}

// O slug aparece no link da loja (/catalogo?categoria=slug); garante que seja único
async function uniqueSlug(base: string) {
  const clean = slugify(base) || "categoria";
  const [exists] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, clean))
    .limit(1);
  return exists ? `${clean}-${Date.now().toString(36).slice(-4)}` : clean;
}

// Duas categorias do mesmo tipo não podem ter o mesmo nome
async function nameTaken(name: string, type: ProductType, exceptId?: string) {
  const term = `%${name.replace(/[\\%_]/g, "\\$&")}%`;
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.type, type),
        ilike(categories.name, term),
        exceptId ? ne(categories.id, exceptId) : undefined,
      ),
    )
    .limit(1);
  return Boolean(row);
}

// ───────────── Criar ─────────────

export async function createCategory(input: unknown): Promise<CategoryResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos",
    };
  }
  const data = parsed.data;

  if (await nameTaken(data.name, data.type)) {
    return { ok: false, error: DUPLICATE };
  }

  try {
    const slug = await uniqueSlug(data.name);
    const [row] = await db
      .insert(categories)
      .values({ name: data.name, slug, type: data.type })
      .returning({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        type: categories.type,
      });

    refreshCategories();
    return { ok: true, category: row };
  } catch (e) {
    if (pgCode(e) === "23505") return { ok: false, error: DUPLICATE };
    console.error(e);
    return { ok: false, error: "Não foi possível criar a categoria" };
  }
}

// ───────────── Renomear ─────────────
// O slug não muda: os links da loja (/catalogo?categoria=slug) continuam valendo

export async function updateCategory(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Categoria inválida" };

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Dados inválidos",
    };
  }
  const data = parsed.data;

  const [current] = await db
    .select({ type: categories.type })
    .from(categories)
    .where(eq(categories.id, id));

  if (!current) return { ok: false, error: "Categoria não encontrada" };
  if (current.type !== data.type) {
    return { ok: false, error: "Não é possível mudar o tipo de uma categoria" };
  }
  if (await nameTaken(data.name, data.type, id)) {
    return { ok: false, error: DUPLICATE };
  }

  try {
    await db
      .update(categories)
      .set({ name: data.name })
      .where(eq(categories.id, id));

    refreshCategories();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23505") return { ok: false, error: DUPLICATE };
    console.error(e);
    return { ok: false, error: "Não foi possível salvar a alteração" };
  }
}

// ───────────── Excluir ─────────────

export async function deleteCategory(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Categoria inválida" };

  const [{ value: used }] = await db
    .select({ value: count() })
    .from(products)
    .where(eq(products.categoryId, id));

  if (used > 0) {
    return {
      ok: false,
      error: `Essa categoria tem ${used} ${used === 1 ? "produto" : "produtos"}. Mova ${used === 1 ? "o produto" : "os produtos"} para outra categoria antes de excluir.`,
    };
  }

  try {
    const [row] = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning({ id: categories.id });

    if (!row) return { ok: false, error: "Categoria não encontrada" };
    refreshCategories();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23503") {
      return {
        ok: false,
        error:
          "Essa categoria ainda tem produtos. Mova-os para outra categoria antes de excluir.",
      };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível excluir a categoria" };
  }
}
