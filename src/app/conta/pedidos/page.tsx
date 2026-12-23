import { ChevronRight, Package } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import { requireUser } from "@/lib/auth/guard";
import { PAYMENT_METHOD_LABELS } from "@/lib/domain/checkout";
import { getUserOrders } from "@/lib/queries/order";
import { formatDateTime, formatPrice } from "@/lib/utils/format";

async function Content() {
  const user = await requireUser("/conta/pedidos");
  const orders = await getUserOrders(user.id);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">
          Histórico
        </p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Meus pedidos</h1>
        <p className="mt-1 text-sm text-ink/60">
          Acompanhe o status e consulte os detalhes das suas compras.
        </p>
      </header>

      {orders.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-16 text-center">
          <Package size={44} strokeWidth={1} className="text-rose" />
          <p className="mt-3 font-medium">Você ainda não fez nenhum pedido</p>
          <p className="mt-1 max-w-sm text-sm text-ink/60">
            Quando você finalizar uma compra, ela aparece aqui com o status
            atualizado.
          </p>
          <Link
            href="/catalogo"
            className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
          >
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/pedido/${o.id}`}
                className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    Pedido #{o.number}{" "}
                    <OrderStatusBadge status={o.status} />
                  </p>
                  <p className="mt-1 text-xs text-ink/55">
                    {formatDateTime(o.createdAt)} · {o.itemCount}{" "}
                    {o.itemCount === 1 ? "item" : "itens"} ·{" "}
                    {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-serif text-xl">{formatPrice(o.total)}</p>
                  <p className="text-xs text-rose">Ver detalhes</p>
                </div>
                <ChevronRight
                  size={18}
                  className="hidden text-ink/30 sm:block"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] animate-pulse rounded-3xl bg-blush" />
      }
    >
      <Content />
    </Suspense>
  );
}
