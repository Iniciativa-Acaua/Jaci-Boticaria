"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  syncOrderPaymentAction,
  updateOrderStatusAction,
} from "@/app/admin/pedidos/actions";
import {
  ORDER_TRANSITIONS,
  type OrderStatus,
} from "@/lib/domain/checkout";

const ACTION_LABELS: Record<OrderStatus, string> = {
  pending: "Reabrir como aguardando",
  paid: "Marcar como pago",
  shipped: "Marcar como enviado",
  delivered: "Marcar como entregue",
  canceled: "Cancelar pedido",
};

export default function AdminOrderActions({
  orderId,
  status,
  canSyncPayment = false,
}: {
  orderId: string;
  status: OrderStatus;
  canSyncPayment?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const transitions = ORDER_TRANSITIONS[status];
  const disabled = busy !== null || syncing;

  async function change(next: OrderStatus) {
    if (
      next === "canceled" &&
      !window.confirm(
        "Cancelar este pedido? O estoque dos itens será devolvido e o uso do cupom, liberado.",
      )
    ) {
      return;
    }

    setError(null);
    setNotice(null);
    setBusy(next);
    const res = await updateOrderStatusAction(orderId, next);
    setBusy(null);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  async function syncPayment() {
    setError(null);
    setNotice(null);
    setSyncing(true);
    const res = await syncOrderPaymentAction(orderId);
    setSyncing(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNotice(res.message);
    router.refresh();
  }

  if (transitions.length === 0 && !canSyncPayment) return null;

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex flex-wrap gap-2">
        {canSyncPayment && (
          <button
            type="button"
            onClick={syncPayment}
            disabled={disabled}
            className="flex items-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm font-medium transition hover:border-rose hover:text-rose disabled:cursor-not-allowed disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <RefreshCw size={15} />
            )}
            {syncing ? "Consultando..." : "Consultar pagamento"}
          </button>
        )}
        {transitions.map((next) => {
          const canceling = next === "canceled";
          return (
            <button
              key={next}
              type="button"
              onClick={() => change(next)}
              disabled={disabled}
              className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                canceling
                  ? "border border-red-200 bg-white text-red-700 hover:bg-red-50"
                  : "bg-ink text-white hover:bg-rose"
              }`}
            >
              {busy === next && <Loader2 size={15} className="animate-spin" />}
              {ACTION_LABELS[next]}
            </button>
          );
        })}
      </div>
      {notice && (
        <p role="status" className="text-xs text-green-700">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
