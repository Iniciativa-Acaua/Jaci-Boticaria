"use server";

import { TOO_MANY, clientIp, rateLimit } from "@/lib/security/rate-limit";
import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { coupons, userCoupons, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  destroySession,
  destroyUserSessions,
  getCurrentSessionId,
  getCurrentUser,
} from "@/lib/auth/session";
import { deleteBlobs } from "@/lib/storage/blob";
import { couponStatus } from "@/lib/domain/coupons";
import { passwordRule, profileSchema } from "@/lib/validators/user";

export type FormState = { error?: string; success?: string };
export type ActionResult = { ok: true } | { ok: false; error: string };

const EXPIRED = "Sua sessão expirou. Entre novamente.";
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

// Nome da restrição violada (ex.: "users_cpf_unique"), para saber qual campo repetiu.
function pgConstraint(e: unknown) {
  const err = e as { constraint?: string; cause?: { constraint?: string } };
  return err?.constraint ?? err?.cause?.constraint ?? "";
}

// Atualiza o nome e a foto também no menu do topo
const refreshAccount = () => {
  revalidatePath("/", "layout");
};

// ───────────── Dados pessoais ─────────────

export async function updateProfileAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: EXPIRED };

  const parsed = profileSchema.safeParse({
    name: text(fd, "name"),
    email: text(fd, "email"),
    phone: text(fd, "phone"),
    cpf: text(fd, "cpf"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const data = parsed.data;

  const [row] = await db
    .select({ email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id));
  if (!row) return { error: EXPIRED };

  // Trocar o e-mail exige a senha atual
  if (data.email !== row.email) {
    const password = text(fd, "currentPassword");
    const ok =
      password && row.passwordHash && (await verifyPassword(password, row.passwordHash));
    if (!ok) return { error: "Para trocar o e-mail, confirme a sua senha atual" };
  }

  try {
    await db.update(users).set(data).where(eq(users.id, user.id));
  } catch (e) {
    if (pgCode(e) === "23505") {
      return {
        error: pgConstraint(e).includes("cpf")
          ? "Já existe uma conta com esse CPF"
          : "Já existe uma conta com esse e-mail",
      };
    }
    console.error(e);
    return { error: "Não foi possível salvar os dados" };
  }

  refreshAccount();
  return { success: "Dados atualizados com sucesso" };
}

export async function updateAvatarAction(url: string | null): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };

  if (url !== null) {
    // Só aceita arquivos que o próprio usuário enviou ao Blob
    let ok = false;
    try {
      const u = new URL(url);
      ok =
        u.protocol === "https:" &&
        u.hostname.endsWith(".blob.vercel-storage.com") &&
        u.pathname.startsWith(`/avatares/${user.id}/`);
    } catch {}
    if (!ok) return { ok: false, error: "Imagem inválida" };
  }

  const [row] = await db
    .select({ avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, user.id));

  await db.update(users).set({ avatarUrl: url }).where(eq(users.id, user.id));
  if (row?.avatarUrl && row.avatarUrl !== url) await deleteBlobs([row.avatarUrl]);

  refreshAccount();
  return { ok: true };
}

// ───────────── Segurança ─────────────

export async function changePasswordAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: EXPIRED };

  const current = text(fd, "current");
  const next = text(fd, "next");

  const check = passwordRule.safeParse(next);
  if (!check.success) return { error: check.error.issues[0]?.message ?? "Senha inválida" };
  if (next !== text(fd, "confirm")) return { error: "As senhas não conferem" };

  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.id));

  if (!row?.passwordHash || !(await verifyPassword(current, row.passwordHash))) {
    return { error: "A senha atual está incorreta" };
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(next) })
    .where(eq(users.id, user.id));

  // Quem estiver com a senha antiga em outro aparelho é desconectado
  await destroyUserSessions(user.id, (await getCurrentSessionId()) ?? undefined);

  revalidatePath("/conta/configuracoes");
  return { success: "Senha alterada. Os outros dispositivos foram desconectados." };
}

export async function signOutOthersAction(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: EXPIRED };

  await destroyUserSessions(user.id, (await getCurrentSessionId()) ?? undefined);

  revalidatePath("/conta/configuracoes");
  return { success: "Os outros dispositivos foram desconectados." };
}

// ───────────── Notificações ─────────────

export async function updateNotificationsAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: EXPIRED };

  await db
    .update(users)
    .set({
      notifyPromotions: fd.get("promotions") === "on",
      notifyOrders: fd.get("orders") === "on",
    })
    .where(eq(users.id, user.id));

  revalidatePath("/conta/configuracoes");
  return { success: "Preferências salvas" };
}

// ───────────── Excluir a conta ─────────────

export async function deleteAccountAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: EXPIRED };

  const [row] = await db
    .select({ passwordHash: users.passwordHash, avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, user.id));

  const password = text(fd, "password");
  if (!row?.passwordHash || !(await verifyPassword(password, row.passwordHash))) {
    return { error: "Senha incorreta" };
  }

  // A loja não pode ficar sem nenhum administrador
  if (user.role === "admin") {
    const [others] = await db
      .select({ value: count() })
      .from(users)
      .where(and(eq(users.role, "admin"), eq(users.status, "active"), ne(users.id, user.id)));
    if (!others.value) {
      return { error: "Você é o único administrador. Promova outra conta antes de excluir esta." };
    }
  }

  try {
    await db.delete(users).where(eq(users.id, user.id));
  } catch (e) {
    if (pgCode(e) === "23503") {
      return {
        error:
          "Sua conta tem pedidos e não pode ser excluída por aqui. Fale com a loja para encerrá-la.",
      };
    }
    console.error(e);
    return { error: "Não foi possível excluir a conta" };
  }

  if (row.avatarUrl) await deleteBlobs([row.avatarUrl]);
  await destroySession();
  redirect("/");
}

// ───────────── Cupons ─────────────

export async function claimCouponAction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: EXPIRED };

  const code = text(fd, "code").trim().toUpperCase();
  if (!code) return { error: "Digite o código do cupom" };
  if (!(await rateLimit(`cupom:${user.id}`, 10, 10 * 60))) return { error: TOO_MANY };

  const [coupon] = await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, code))
    .limit(1);

  if (!coupon || !coupon.isActive) return { error: "Cupom não encontrado" };

  const status = couponStatus(coupon, new Date());
  if (status === "expirado") return { error: "Este cupom expirou" };
  if (status === "esgotado") return { error: "Este cupom já atingiu o limite de usos" };

  const inserted = await db
    .insert(userCoupons)
    .values({ userId: user.id, couponId: coupon.id })
    .onConflictDoNothing()
    .returning({ couponId: userCoupons.couponId });

  if (inserted.length === 0) return { error: "Esse cupom já está na sua carteira" };

  revalidatePath("/conta", "layout");
  return { success: `Cupom ${coupon.code} adicionado à sua carteira` };
}