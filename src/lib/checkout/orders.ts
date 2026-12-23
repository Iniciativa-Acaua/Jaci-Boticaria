import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { coupons, orderItems, orders, productVariants } from "@/db/schema";
import type { PaymentMeta } from "@/lib/domain/checkout";

export type OrderRow = typeof orders.$inferSelect;
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Devolve o estoque dos itens e libera o uso do cupom de um pedido cancelado.
export async function restoreOrderStockAndCoupon(
  tx: Tx,
  order: { id: string; couponId: string | null },
) {
  const items = await tx
    .select({
      variantId: orderItems.variantId,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  // Sempre na mesma ordem (id da variante) para evitar deadlock com o checkout
  for (const item of [...items].sort((a, b) =>
    a.variantId.localeCompare(b.variantId),
  )) {
    await tx
      .update(productVariants)
      .set({ stock: sql`${productVariants.stock} + ${item.quantity}` })
      .where(eq(productVariants.id, item.variantId));
  }

  if (order.couponId) {
    await tx
      .update(coupons)
      .set({ usesCount: sql`greatest(${coupons.usesCount} - 1, 0)` })
      .where(eq(coupons.id, order.couponId));
  }
}

// Cancela um pedido já travado (SELECT ... FOR UPDATE) na transação: devolve
// estoque/cupom, aplica o patch no payment_meta e grava canceledAt.
export async function cancelLockedOrder(
  tx: Tx,
  order: OrderRow,
  metaPatch: Partial<PaymentMeta>,
  now = new Date(),
): Promise<PaymentMeta> {
  await restoreOrderStockAndCoupon(tx, order);
  const meta: PaymentMeta = {
    ...(order.paymentMeta ?? {}),
    ...metaPatch,
    canceledAt: now.toISOString(),
  };
  await tx
    .update(orders)
    .set({ status: "canceled", paymentMeta: meta })
    .where(eq(orders.id, order.id));
  return meta;
}
