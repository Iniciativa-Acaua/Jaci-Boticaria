"use server";

import { randomInt } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { isUuid } from "@/lib/queries/admin";
import { getCurrentUser } from "@/lib/auth/session";
import { toDateInput } from "@/lib/utils/format";
import {
  couponSchema,
  generateSchema,
  type CouponInput,
} from "@/lib/validators/coupon";

export type ActionResult = { ok: true } | { ok: false; error: string };

export type GeneratedCoupon = {
  id: string;
  code: string;
  percentOff: number;
  expiresAt: string | null;
  maxUses: number | null;
};
export type GenerateResult =
  | { ok: true; coupon: GeneratedCoupon }
  | { ok: false; error: string };

const FORBIDDEN = "Você não tem permissão para fazer isso";

async function isAdmin() {
  const user = await getCurrentUser();
  return user?.role === "admin";
}

function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

// Sem letras e números que se confundem (0/O, 1/I/L)
const CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const randomSuffix = (n: number) =>
  Array.from({ length: n }, () => CHARS[randomInt(CHARS.length)]).join("");

// A validade termina às 23:59:59 no horário de Brasília (UTC-3)
const endOfDay = (day: string) => new Date(`${day}T23:59:59-03:00`);

function dayFromNow(days: number) {
  const base = new Date(`${toDateInput(new Date())}T12:00:00-03:00`);
  base.setUTCDate(base.getUTCDate() + days);
  return toDateInput(base);
}

function valuesFrom(data: CouponInput) {
  return {
    code: data.code,
    percentOff: data.kind === "percent" ? data.percent : null,
    amountOff: data.kind === "amount" ? data.amount : null,
    expiresAt: data.expiresAt ? endOfDay(data.expiresAt) : null,
    maxUses: data.maxUses,
    isActive: data.isActive,
  };
}

const refresh = () => revalidatePath("/admin/cupons");

// ───────────── Gerar aleatório ─────────────

export async function generateCoupon(input: unknown): Promise<GenerateResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };

  const parsed = generateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const { percent, days, maxUses } = parsed.data;
  const expiresAt = days ? endOfDay(dayFromNow(days)) : null;

  // Se o código sortear igual a um existente, tenta outro
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = `ESSENCIA${percent}-${randomSuffix(4)}`;
    try {
      const [row] = await db
        .insert(coupons)
        .values({ code, percentOff: percent, expiresAt, maxUses })
        .returning({
          id: coupons.id,
          code: coupons.code,
          expiresAt: coupons.expiresAt,
          maxUses: coupons.maxUses,
        });

      refresh();
      return {
        ok: true,
        coupon: {
          id: row.id,
          code: row.code,
          percentOff: percent,
          expiresAt: row.expiresAt?.toISOString() ?? null,
          maxUses: row.maxUses,
        },
      };
    } catch (e) {
      if (pgCode(e) !== "23505") {
        console.error(e);
        return { ok: false, error: "Não foi possível gerar o cupom" };
      }
    }
  }

  return { ok: false, error: "Não foi possível gerar um código único. Tente de novo." };
}

// ───────────── Criar e editar (personalizado) ─────────────

export async function createCoupon(input: unknown): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };

  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const data = parsed.data;

  if (data.expiresAt) {
    if (Number.isNaN(endOfDay(data.expiresAt).getTime())) {
      return { ok: false, error: "Data de validade inválida" };
    }
    if (data.expiresAt < toDateInput(new Date())) {
      return { ok: false, error: "A validade não pode estar no passado" };
    }
  }

  try {
    await db.insert(coupons).values(valuesFrom(data));
    refresh();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23505") {
      return { ok: false, error: "Já existe um cupom com esse código" };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível criar o cupom" };
  }
}

export async function updateCoupon(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Cupom inválido" };

  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  }
  const data = parsed.data;

  if (data.expiresAt && Number.isNaN(endOfDay(data.expiresAt).getTime())) {
    return { ok: false, error: "Data de validade inválida" };
  }

  const [current] = await db
    .select({ usesCount: coupons.usesCount })
    .from(coupons)
    .where(eq(coupons.id, id));

  if (!current) return { ok: false, error: "Cupom não encontrado" };
  if (data.maxUses !== null && data.maxUses < current.usesCount) {
    return {
      ok: false,
      error: `O limite não pode ser menor que os usos já feitos (${current.usesCount})`,
    };
  }

  try {
    await db.update(coupons).set(valuesFrom(data)).where(eq(coupons.id, id));
    refresh();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23505") {
      return { ok: false, error: "Já existe um cupom com esse código" };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível salvar o cupom" };
  }
}

// ───────────── Ativar e excluir ─────────────

export async function toggleCouponActive(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Cupom inválido" };

  const [row] = await db
    .update(coupons)
    .set({ isActive: sql`NOT ${coupons.isActive}` })
    .where(eq(coupons.id, id))
    .returning({ id: coupons.id });

  if (!row) return { ok: false, error: "Cupom não encontrado" };
  refresh();
  return { ok: true };
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: FORBIDDEN };
  if (!isUuid(id)) return { ok: false, error: "Cupom inválido" };

  try {
    const [row] = await db
      .delete(coupons)
      .where(eq(coupons.id, id))
      .returning({ id: coupons.id });

    if (!row) return { ok: false, error: "Cupom não encontrado" };
    refresh();
    return { ok: true };
  } catch (e) {
    if (pgCode(e) === "23503") {
      return {
        ok: false,
        error: "Este cupom já foi usado em pedidos e não pode ser excluído. Desative-o.",
      };
    }
    console.error(e);
    return { ok: false, error: "Não foi possível excluir o cupom" };
  }
}