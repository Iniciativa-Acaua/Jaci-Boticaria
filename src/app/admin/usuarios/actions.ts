"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isUuid } from "@/lib/queries/admin";
import { hashPassword } from "@/lib/auth/password";
import {
  destroyUserSessions,
  getCurrentSessionId,
  getCurrentUser,
} from "@/lib/auth/session";
import { deleteBlobs } from "@/lib/storage/blob";
import {
  createUserSchema,
  passwordRule,
  updateUserSchema,
} from "@/lib/validators/user";

export type ActionResult = { ok: true } | { ok: false; error: string };

const FORBIDDEN = "Você não tem permissão para fazer isso";
const SELF = "Você não pode fazer isso com a sua própria conta";

async function adminUser() {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}

function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

const refresh = () => revalidatePath("/admin/usuarios");

// ───────────── Criar ─────────────

export async function createUser(input: unknown): Promise<ActionResult> {
  if (!(await adminUser())) return { ok: false, error: FORBIDDEN };

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { password, ...data } = parsed.data;

  try {
    await db.insert(users).values({
      ...data,
      passwordHash: await hashPassword(password),
    });
    refresh();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23505") {
      return { ok: false, error: "Já existe uma conta com esse e-mail" };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível criar o usuário" };
  }
}

// ───────────── Editar ─────────────

export async function updateUser(id: string, input: unknown): Promise<ActionResult> {
  const actor = await adminUser();
  if (!actor) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Usuário inválido" };

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { newPassword, ...data } = parsed.data;

  // Impede o admin de se trancar para fora do painel
  if (id === actor.id && (data.role !== "admin" || data.status !== "active")) {
    return {
      ok: false,
      error: "Você não pode rebaixar nem bloquear a sua própria conta",
    };
  }

  let passwordHash: string | undefined;
  if (newPassword) {
    const check = passwordRule.safeParse(newPassword);
    if (!check.success) {
      return { ok: false, error: check.error.issues[0]?.message ?? "Senha inválida" };
    }
    passwordHash = await hashPassword(newPassword);
  }

  try {
    const [row] = await db
      .update(users)
      .set({ ...data, ...(passwordHash ? { passwordHash } : {}) })
      .where(eq(users.id, id))
      .returning({ id: users.id });

    if (!row) return { ok: false, error: "Usuário não encontrado" };

    // Bloqueio ou senha nova derrubam as sessões abertas (menos a de quem está editando)
    if (data.status === "blocked" || passwordHash) {
      const keep = id === actor.id ? ((await getCurrentSessionId()) ?? undefined) : undefined;
      await destroyUserSessions(id, keep);
    }

    refresh();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23505") {
      return { ok: false, error: "Já existe uma conta com esse e-mail" };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível salvar o usuário" };
  }
}

// ───────────── Bloquear e excluir ─────────────

export async function toggleUserBlocked(id: string): Promise<ActionResult> {
  const actor = await adminUser();
  if (!actor) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Usuário inválido" };
  if (id === actor.id) return { ok: false, error: SELF };

  const [target] = await db
    .select({ status: users.status })
    .from(users)
    .where(eq(users.id, id));
  if (!target) return { ok: false, error: "Usuário não encontrado" };

  const next = target.status === "active" ? "blocked" : "active";
  await db.update(users).set({ status: next }).where(eq(users.id, id));
  if (next === "blocked") await destroyUserSessions(id);

  refresh();
  return { ok: true };
}

export async function deleteUser(id: string): Promise<ActionResult> {
  const actor = await adminUser();
  if (!actor) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Usuário inválido" };
  if (id === actor.id) return { ok: false, error: SELF };

  try {
    const [row] = await db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ avatarUrl: users.avatarUrl });

    if (!row) return { ok: false, error: "Usuário não encontrado" };
    if (row.avatarUrl) await deleteBlobs([row.avatarUrl]);

    refresh();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23503") {
      return {
        ok: false,
        error: "Este usuário tem pedidos e não pode ser excluído. Bloqueie a conta.",
      };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível excluir o usuário" };
  }
}