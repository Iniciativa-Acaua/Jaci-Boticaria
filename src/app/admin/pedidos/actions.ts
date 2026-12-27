"use server";

import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  applyMercadoPagoSnapshot,
  revalidateOrderPaths,
} from "@/lib/checkout/order-payments";
import { restoreOrderStockAndCoupon } from "@/lib/checkout/orders";
import {
  fetchMercadoPagoPayment,
  searchMercadoPagoPayment,
} from "@/lib/checkout/payment/mercadopago";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  ORDER_TRANSITIONS,
  type OrderStatus,
  type PaymentMeta,
} from "@/lib/domain/checkout";
import {
  notifyOrderCanceled,
  notifyOrderDelivered,
  notifyOrderShipped,
  notifyPaymentApproved,
} from "@/lib/notifications/orders";
import { isUuid } from "@/lib/queries/admin";

export type UpdateOrderResult =
  | { ok: true; status: OrderStatus }
  | { ok: false; error: string };

export type SyncPaymentResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const FORBIDDEN = "Você não tem permissão para fazer isso";

class TransitionError extends Error {}

// Avança o status do pedido seguindo ORDER_TRANSITIONS.
// Cancelar devolve o estoque dos itens e libera o uso do cupom.
export async function updateOrderStatusAction(
  orderId: string,
  status: string,
): Promise<UpdateOrderResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: FORBIDDEN };
  if (!isUuid(orderId)) return { ok: false, error: "Pedido inválido" };
  if (!ORDER_STATUSES.includes(status as OrderStatus)) {
    return { ok: false, error: "Status inválido" };
  }
  const next = status as OrderStatus;
  let changed = false;

  try {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .for("update")
        .limit(1);
      if (!order) throw new TransitionError("Pedido não encontrado");
      if (order.status === next) return;

      if (!ORDER_TRANSITIONS[order.status].includes(next)) {
        throw new TransitionError(
          `Não é possível mudar de "${ORDER_STATUS_META[order.status].label}" para "${ORDER_STATUS_META[next].label}".`,
        );
      }

      const now = new Date();
      const meta: PaymentMeta = { ...(order.paymentMeta ?? {}) };

      if (next === "canceled") {
        await restoreOrderStockAndCoupon(tx, order);
        meta.canceledAt = now.toISOString();
      }

      if (next === "paid") meta.paidAt = now.toISOString();

      await tx
        .update(orders)
        .set({ status: next, paymentMeta: meta })
        .where(eq(orders.id, orderId));
      changed = true;
    });
  } catch (e) {
    if (e instanceof TransitionError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Não foi possível atualizar o pedido" };
  }

  revalidateOrderPaths(orderId);

  // Só avisa quando o status realmente mudou (evita aviso duplicado)
  if (changed) {
    if (next === "paid") after(() => notifyPaymentApproved(orderId));
    if (next === "shipped") after(() => notifyOrderShipped(orderId));
    if (next === "delivered") after(() => notifyOrderDelivered(orderId));
    if (next === "canceled") after(() => notifyOrderCanceled(orderId));
  }

  return { ok: true, status: next };
}

// Consulta o pagamento no Mercado Pago e aplica o status ao pedido.
// Funciona como fallback do webhook (ex.: atraso, falha de rede ou teste local).
export async function syncOrderPaymentAction(
  orderId: string,
): Promise<SyncPaymentResult> {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return { ok: false, error: FORBIDDEN };
  if (!isUuid(orderId)) return { ok: false, error: "Pedido inválido" };

  try {
    const [order] = await db
      .select({ paymentMeta: orders.paymentMeta })
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);
    if (!order) return { ok: false, error: "Pedido não encontrado" };

    const meta = order.paymentMeta;
    if (meta?.provider !== "mercadopago") {
      return { ok: false, error: "Este pedido não usa o Mercado Pago." };
    }

    const snapshot = meta.paymentId
      ? await fetchMercadoPagoPayment(meta.paymentId)
      : await searchMercadoPagoPayment(orderId);
    if (!snapshot) {
      return {
        ok: false,
        error: "Nenhum pagamento encontrado no Mercado Pago para este pedido.",
      };
    }

    const result = await applyMercadoPagoSnapshot(snapshot);
    if (result.becamePaid) after(() => notifyPaymentApproved(orderId));
    else if (result.canceled) after(() => notifyOrderCanceled(orderId));
    revalidateOrderPaths(orderId);

    return result.found
      ? { ok: true, message: result.message }
      : { ok: false, error: result.message };
  } catch (e) {
    console.error("[admin] syncOrderPaymentAction:", e);
    return {
      ok: false,
      error: "Não foi possível consultar o Mercado Pago agora.",
    };
  }
}
