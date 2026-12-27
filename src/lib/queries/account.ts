import "server-only";
import { and, desc, eq, gt, ne, count } from "drizzle-orm";
import { db } from "@/db";
import { coupons, orders, sessions, userCoupons, users } from "@/db/schema";
import { couponStatus, type CouponDTO } from "@/lib/domain/coupons";

export async function getAccountProfile(userId: string) {
  const [row] = await db
    .select({
      id: users.id,
      number: users.number,
      name: users.name,
      email: users.email,
      phone: users.phone,
      cpf: users.cpf,
      role: users.role,
      status: users.status,
      avatarUrl: users.avatarUrl,
      notifyPromotions: users.notifyPromotions,
      notifyOrders: users.notifyOrders,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return row ?? null;
}

// Cupons que o cliente adicionou à carteira
export async function getWallet(userId: string): Promise<CouponDTO[]> {
  const rows = await db
    .select({ coupon: coupons })
    .from(userCoupons)
    .innerJoin(coupons, eq(coupons.id, userCoupons.couponId))
    .where(eq(userCoupons.userId, userId))
    .orderBy(desc(userCoupons.createdAt));

  const now = new Date();

  return rows.map(({ coupon: c }) => ({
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
}

export type UsedCouponDTO = {
  orderId: string;
  orderNumber: number;
  code: string;
  percentOff: number | null;
  amountOff: number | null;
  discount: number; // centavos economizados nesse pedido
  usedAt: string; // ISO
};

// Cupons que o cliente usou em pedidos (pedidos cancelados não contam)
export async function getUsedCoupons(userId: string): Promise<UsedCouponDTO[]> {
  const rows = await db
    .select({
      orderId: orders.id,
      orderNumber: orders.number,
      code: coupons.code,
      percentOff: coupons.percentOff,
      amountOff: coupons.amountOff,
      discount: orders.discount,
      usedAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(coupons, eq(coupons.id, orders.couponId))
    .where(and(eq(orders.userId, userId), ne(orders.status, "canceled")))
    .orderBy(desc(orders.createdAt));

  return rows.map((r) => ({ ...r, usedAt: r.usedAt.toISOString() }));
}

export async function getAccountSummary(userId: string) {
  const [wallet, used, [{ value: ordersCount }]] = await Promise.all([
    getWallet(userId),
    getUsedCoupons(userId),
    db
      .select({ value: count() })
      .from(orders)
      .where(and(eq(orders.userId, userId), ne(orders.status, "canceled"))),
  ]);

  return {
    available: wallet.filter((c) => c.status === "ativo").length,
    used: used.length,
    totalDiscount: used.reduce((sum, u) => sum + u.discount, 0),
    orders: ordersCount,
  };
}

export async function getActiveSessionCount(userId: string) {
  const [row] = await db
    .select({ value: count() })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date())));
  return row?.value ?? 0;
}