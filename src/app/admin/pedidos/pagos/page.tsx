import { ArrowLeft, MapPin, PackageCheck } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import AdminOrderActions from "@/components/admin/orders/AdminOrderActions";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import { formatAddressLine, formatZip } from "@/lib/domain/checkout";
import { getPaidOrdersForPacking } from "@/lib/queries/order";
import { formatDateTime, formatPrice } from "@/lib/utils/format";

async function Content() {
  const orders = await getPaidOrdersForPacking();

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Operação
          </p>
          <h1 className="mt-1 font-serif text-4xl">Pedidos pagos</h1>
          <p className="mt-1 max-w-xl text-sm text-ink/60">
            Pedidos com pagamento confirmado aguardando separação e envio. Os
            mais antigos aparecem primeiro.
          </p>
        </div>

        <Link
          href="/admin/pedidos"
          className="flex items-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm transition hover:border-rose hover:text-rose"
        >
          <ArrowLeft size={16} /> Todos os pedidos
        </Link>
      </header>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-blush">
            <PackageCheck size={26} strokeWidth={1.5} className="text-rose" />
          </span>
          <p className="mt-3 font-serif text-2xl">Tudo separado por aqui</p>
          <p className="mt-1 text-sm text-ink/60">
            Nenhum pedido pago aguardando envio. Assim que um pagamento for
            confirmado, o pedido aparece nesta lista.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-ink/60">
            <span className="font-semibold text-ink">{orders.length}</span>{" "}
            {orders.length === 1
              ? "pedido aguardando separação"
              : "pedidos aguardando separação"}
          </p>

          <div className="space-y-5">
            {orders.map((o) => {
              const units = o.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <article
                  key={o.id}
                  className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/10"
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink/10 px-5 py-4">
                    <Link
                      href={`/admin/pedidos/${o.id}`}
                      className="font-serif text-2xl transition hover:text-rose"
                    >
                      #{o.number}
                    </Link>
                    <OrderStatusBadge status={o.status} />
                    {o.paymentMeta?.paidAt && (
                      <span className="text-xs text-ink/50">
                        Pago em {formatDateTime(o.paymentMeta.paidAt)}
                      </span>
                    )}
                    <span className="ml-auto font-semibold tabular-nums">
                      {formatPrice(o.total)}
                    </span>
                  </div>

                  <div className="grid gap-5 px-5 py-5 md:grid-cols-[1fr_270px]">
                    <div className="min-w-0">
                      <h2 className="text-xs font-medium uppercase tracking-wider text-ink/45">
                        Separe {units} {units === 1 ? "item" : "itens"}
                      </h2>
                      <ul className="mt-2 divide-y divide-ink/10">
                        {o.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center gap-3 py-3 first:pt-2 last:pb-0"
                          >
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink text-sm font-semibold text-white tabular-nums">
                              {item.quantity}×
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium">
                                {item.name}
                              </span>
                              {item.label && (
                                <span className="block text-xs text-ink/55">
                                  {item.label}
                                </span>
                              )}
                            </span>
                            <span className="whitespace-nowrap text-sm text-ink/70 tabular-nums">
                              {formatPrice(item.lineTotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="min-w-0 rounded-2xl bg-cream/70 p-4">
                      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink/45">
                        <MapPin size={14} className="text-rose" /> Enviar para
                      </p>
                      <p className="mt-2 text-sm font-medium">{o.shipRecipient}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-ink/70">
                        {formatAddressLine({
                          street: o.shipStreet,
                          number: o.shipNumber,
                          complement: o.shipComplement,
                          neighborhood: o.shipNeighborhood,
                          city: o.shipCity,
                          state: o.shipState,
                        })}
                      </p>
                      <p className="mt-0.5 text-xs text-ink/50">
                        CEP {formatZip(o.shipZipCode)}
                      </p>
                      <Link
                        href={`/admin/pedidos/${o.id}`}
                        className="mt-3 inline-block text-xs font-medium text-rose transition hover:underline"
                      >
                        Ver detalhes do pedido
                      </Link>
                    </div>
                  </div>

                  <div className="border-t border-ink/10 px-5 py-3">
                    <AdminOrderActions orderId={o.id} status={o.status} />
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function PaidOrdersPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-3xl bg-blush" />
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}
