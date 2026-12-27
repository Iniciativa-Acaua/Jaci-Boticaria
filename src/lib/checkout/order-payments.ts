import "server-only";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { orders } from "@/db/schema";
import type { OrderStatus, PaymentMeta } from "@/lib/domain/checkout";
import { UUID_RE } from "@/lib/validators/checkout";
import { cancelLockedOrder } from "./orders";
import type { MpPaymentSnapshot } from "./payment/mercadopago";

// Aplica o estado de um pagamento do Mercado Pago ao pedido correspondente.
// Fonte da verdade é sempre o pagamento buscado na API do MP (nunca o corpo
// do webhook), e o valor pago precisa bater com o total do pedido.

export type SnapshotApplyResult = {
  found: boolean;
  orderId: string | null;
  orderStatus: OrderStatus | null;
  becamePaid: boolean;
  // true quando este aviso do MP cancelou o pedido (recusado, expirado, estorno)
  canceled: boolean;
  // true só no primeiro aviso de pagamento em pedido cancelado
  refundNeeded?: boolean;
  message: string;
};

export function revalidateOrderPaths(orderId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/pedidos");
  revalidatePath("/admin/pedidos/pagos");
  revalidatePath(`/admin/pedidos/${orderId}`);
  revalidatePath("/conta/pedidos");
  revalidatePath(`/pedido/${orderId}`);
}

export async function applyMercadoPagoSnapshot(
  snapshot: MpPaymentSnapshot,
): Promise<SnapshotApplyResult> {
  const orderId = snapshot.externalReference ?? "";
  if (!UUID_RE.test(orderId)) {
    console.warn(
      "[mercadopago] notificação sem external_reference válido:",
      snapshot.id,
      snapshot.externalReference,
    );
    return {
      found: false,
      orderId: null,
      orderStatus: null,
      becamePaid: false,
      canceled: false,
      message: "Pagamento não está vinculado a um pedido desta loja.",
    };
  }

  const result = await db.transaction(async (tx): Promise<SnapshotApplyResult> => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update")
      .limit(1);

    if (!order) {
      console.warn("[mercadopago] pedido não encontrado:", orderId, snapshot.id);
      return {
        found: false,
        orderId,
        orderStatus: null,
        becamePaid: false,
        canceled: false,
        message: "Pedido não encontrado.",
      };
    }

    if (snapshot.amountCents !== order.total) {
      console.error("[mercadopago] valor divergente:", {
        paymentId: snapshot.id,
        orderId,
        esperado: order.total,
        recebido: snapshot.amountCents,
      });
      return {
        found: false,
        orderId,
        orderStatus: order.status,
        becamePaid: false,
        canceled: false,
        message: "O valor do pagamento não confere com o total do pedido.",
      };
    }

    const prev: PaymentMeta = order.paymentMeta ?? {};
    if (prev.provider === "simulated" || prev.simulated) {
      console.warn("[mercadopago] pagamento real para pedido simulado:", orderId);
      return {
        found: false,
        orderId,
        orderStatus: order.status,
        becamePaid: false,
        canceled: false,
        message: "Este pedido foi criado com pagamento simulado.",
      };
    }

    const now = new Date();
    const meta: PaymentMeta = {
      ...prev,
      provider: "mercadopago",
      paymentId: snapshot.id,
    };
    if (snapshot.statusDetail) meta.statusDetail = snapshot.statusDetail;
    else delete meta.statusDetail;

    let status: OrderStatus = order.status;
    let becamePaid = false;
    let alreadyPaid = false;
    let canceled = false;
    const s = snapshot.status;

    if (s === "approved") {
      if (order.status === "pending") {
        status = "paid";
        becamePaid = true;
        meta.paidAt = snapshot.paidAt ?? now.toISOString();
        if (order.paymentMethod === "credit_card" && snapshot.card) {
          meta.card = snapshot.card;
        }
        // Mantém o QR/linha guardados na criação (o snapshot novo recalcula o
        // vencimento a partir de agora, sem a data original)
        if (order.paymentMethod === "pix" && snapshot.pix && !prev.pix) {
          meta.pix = snapshot.pix;
        }
        if (order.paymentMethod === "boleto" && snapshot.boleto && !prev.boleto) {
          meta.boleto = snapshot.boleto;
        }
      } else if (order.status === "canceled") {
        meta.refundNeeded = true;
        console.warn(
          "[mercadopago] pagamento aprovado após cancelamento:",
          orderId,
          snapshot.id,
        );
      } else {
        alreadyPaid = true;
      }
    } else if (
      s === "pending" ||
      s === "in_process" ||
      s === "authorized"
    ) {
      if (order.paymentMethod === "credit_card" && snapshot.card && !meta.card) {
        meta.card = snapshot.card;
      }
      // Order criada de forma assíncrona: o Pix/boleto chega depois via webhook
      if (order.paymentMethod === "pix" && snapshot.pix && !prev.pix) {
        meta.pix = snapshot.pix;
      }
      if (order.paymentMethod === "boleto" && snapshot.boleto && !prev.boleto) {
        meta.boleto = snapshot.boleto;
      }
    } else if (s === "rejected" || s === "cancelled" || s === "expired") {
      if (order.status === "pending") {
        await cancelLockedOrder(tx, { ...order, paymentMeta: meta }, {}, now);
        status = "canceled";
        canceled = true;
      }
    } else if (s === "refunded" || s === "charged_back") {
      if (order.status === "pending" || order.status === "paid") {
        await cancelLockedOrder(tx, { ...order, paymentMeta: meta }, {}, now);
        status = "canceled";
        canceled = true;
      } else {
        console.warn(
          "[mercadopago] estorno em pedido já",
          order.status,
          orderId,
          snapshot.id,
        );
      }
    } else {
      console.warn(
        "[mercadopago] status desconhecido:",
        s,
        orderId,
        snapshot.id,
      );
    }

    if (!canceled) {
      await tx
        .update(orders)
        .set({ status, paymentMeta: meta })
        .where(eq(orders.id, order.id));
    }

    const message = becamePaid
      ? "Pagamento aprovado! O pedido foi marcado como pago."
      : canceled
        ? "O pagamento não foi concluído e o pedido foi cancelado (estoque e cupom devolvidos)."
        : meta.refundNeeded
          ? "Pagamento recebido em pedido cancelado: faça o estorno no painel do Mercado Pago."
          : alreadyPaid
          ? "Este pedido já está com o pagamento confirmado."
          : order.status === "canceled"
            ? "O pedido já está cancelado."
            : `Pagamento pendente no Mercado Pago (${s}).`;

    return {
      found: true,
      orderId: order.id,
      orderStatus: status,
      becamePaid,
      canceled,
      refundNeeded: Boolean(meta.refundNeeded) && !prev.refundNeeded,
      message,
    };
  });

  if (result.found) revalidateOrderPaths(orderId);
  return result;
}
