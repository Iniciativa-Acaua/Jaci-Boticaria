import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  ilike,
  isNull,
  lt,
  lte,
  not,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guard";
import {
  couponStatus,
  type CouponDTO,
  type CouponSort,
  type CouponStatus,
} from "@/lib/domain/coupons";

export const COUPON_PAGE_SIZE = 10;

// O banco guarda as datas em UTC
const nowUtc = sql`(now() at time zone 'utc')`;
const notExpired = or(isNull(coupons.expiresAt), gt(coupons.expiresAt, nowUtc))!;
const hasUses = or(isNull(coupons.maxUses), lt(coupons.usesCount, coupons.maxUses))!;

// Mesmas regras de couponStatus(), mas em SQL, para filtrar e contar
const statusCond: Record<CouponStatus, SQL> = {
  ativo: and(eq(coupons.isActive, true), notExpired, hasUses)!,
  inativo: eq(coupons.isActive, false),
  expirado: and(eq(coupons.isActive, true), lte(coupons.expiresAt, nowUtc))!,
  esgotado: and(eq(coupons.isActive, true), notExpired, not(hasUses))!,
};

export async function getAdminCoupons(f: {
  q?: string;
  status?: CouponStatus;
  discount?: number | "valor";
  sort: CouponSort;
  page: number;
}) {
  await requireAdmin();

  const conditions: SQL[] = [];

  if (f.q) {
    const term = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(ilike(coupons.code, term));
  }
  if (f.status) conditions.push(statusCond[f.status]);
  if (f.discount === "valor") conditions.push(sql`${coupons.amountOff} IS NOT NULL`);
  else if (f.discount) conditions.push(eq(coupons.percentOff, f.discount));

  const where = conditions.length ? and(...conditions) : undefined;

  const order = {
    recentes: [desc(coupons.createdAt)],
    expiracao: [asc(coupons.expiresAt), desc(coupons.createdAt)],
    desconto: [sql`${coupons.percentOff} DESC NULLS LAST`, desc(coupons.createdAt)],
    usos: [desc(coupons.usesCount), desc(coupons.createdAt)],
    codigo: [asc(coupons.code)],
  }[f.sort];

  const [rows, [{ value: total }], [stats]] = await Promise.all([
    db
      .select()
      .from(coupons)
      .where(where)
      .orderBy(...order)
      .limit(COUPON_PAGE_SIZE)
      .offset((f.page - 1) * COUPON_PAGE_SIZE),
    db.select({ value: count() }).from(coupons).where(where),
    // Resumo geral (sem os filtros)
    db
      .select({
        total: count(),
        active: sql<number>`count(*) FILTER (WHERE ${statusCond.ativo})`.mapWith(Number),
        expired: sql<number>`count(*) FILTER (WHERE ${statusCond.expirado})`.mapWith(Number),
        uses: sql<number>`coalesce(sum(${coupons.usesCount}), 0)`.mapWith(Number),
      })
      .from(coupons),
  ]);

  const now = new Date();

  const items: CouponDTO[] = rows.map((c) => ({
    id: c.id,
    code: c.code,
    percentOff: c.percentOff,
    amountOff: c.amountOff,
    expiresAt: c.expiresAt?.toISOString() ?? null,
    isActive: c.isActive,
    maxUses: c.maxUses,
    usesCount: c.usesCount,
    createdAt: c.createdAt.toISOString(),
    status: couponStatus(c, now),
  }));

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / COUPON_PAGE_SIZE)),
    stats,
  };
}