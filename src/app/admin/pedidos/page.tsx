import { Ban, CircleCheck, Clock, PackageCheck, ReceiptText } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
} from "@/lib/domain/checkout";
import { getAdminOrders, ORDERS_PAGE_SIZE } from "@/lib/queries/order";
import { formatDateTime, formatPrice } from "@/lib/utils/format";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function Stat({
  label,
  value,
  Icon,
}: {
  label: string;
  value: number;
  Icon: typeof ReceiptText;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-ink/10">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blush">
        <Icon size={20} strokeWidth={1.5} className="text-rose" />
      </span>
      <div>
        <p className="text-xs text-ink/55">{label}</p>
        <p className="font-serif text-3xl leading-tight">{value}</p>
      </div>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;

  const q = one(sp.q)?.trim().slice(0, 60) || undefined;
  const statusParam = one(sp.status);
  const status = ORDER_STATUSES.find((s) => s === statusParam);
  const page = Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1);

  const { items, total, totalPages, stats } = await getAdminOrders({
    q,
    status,
    page,
  });

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (n > 1) p.set("page", String(n));
    const qs = p.toString();
    return qs ? `/admin/pedidos?${qs}` : "/admin/pedidos";
  };

  const tabHref = (s?: OrderStatus) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (s) p.set("status", s);
    const qs = p.toString();
    return qs ? `/admin/pedidos?${qs}` : "/admin/pedidos";
  };

  const filtered = Boolean(q || status);
  const from = total === 0 ? 0 : (page - 1) * ORDERS_PAGE_SIZE + 1;
  const to = Math.min(page * ORDERS_PAGE_SIZE, total);

  const tabs: { key?: OrderStatus; label: string; count: number }[] = [
    { key: undefined, label: "Todos", count: stats.all },
    ...ORDER_STATUSES.map((s) => ({
      key: s,
      label: ORDER_STATUS_META[s].label,
      count: stats[s],
    })),
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Vendas
          </p>
          <h1 className="mt-1 font-serif text-4xl">Pedidos</h1>
          <p className="mt-1 text-sm text-ink/60">
            Acompanhe os pedidos da loja e atualize o status de cada um.
          </p>
        </div>

        <Link
          href="/admin/pedidos/pagos"
          className="flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose"
        >
          <PackageCheck size={16} /> Separar pedidos pagos
          {stats.paid > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white/20 px-1.5 text-xs font-semibold">
              {stats.paid}
            </span>
          )}
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total de pedidos" value={stats.all} Icon={ReceiptText} />
        <Stat
          label="Aguardando pagamento"
          value={stats.pending}
          Icon={Clock}
        />
        <Stat label="Pagos" value={stats.paid} Icon={CircleCheck} />
        <Stat label="Cancelados" value={stats.canceled} Icon={Ban} />
      </div>

      <div className="space-y-4">
        <form
          method="GET"
          action="/admin/pedidos"
          className="flex flex-wrap gap-2"
        >
          {status && <input type="hidden" name="status" value={status} />}
          <input
            type="search"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Buscar por nº do pedido, cliente ou e-mail"
            aria-label="Buscar pedidos"
            className="min-w-0 flex-1 rounded-xl border border-ink/10 bg-white px-3.5 py-2.5 text-sm outline-none transition placeholder:text-ink/35 focus:border-rose focus:ring-4 focus:ring-rose/15 sm:max-w-md"
          />
          <button
            type="submit"
            className="rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-rose"
          >
            Buscar
          </button>
          {q && (
            <Link
              href={tabHref(status)}
              className="rounded-full border border-ink/20 px-4 py-2.5 text-sm transition hover:border-ink/40"
            >
              Limpar
            </Link>
          )}
        </form>

        <nav aria-label="Filtrar por status" className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = t.key === status;
            return (
              <Link
                key={t.key ?? "all"}
                href={tabHref(t.key)}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${
                  active
                    ? "border-ink bg-ink text-white shadow"
                    : "border-ink/15 bg-white hover:border-rose hover:text-rose"
                }`}
              >
                {t.label} ({t.count})
              </Link>
            );
          })}
        </nav>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
          <p className="font-serif text-2xl">Nenhum pedido por aqui</p>
          <p className="mt-1 text-sm text-ink/60">
            {filtered
              ? "Nenhum pedido combina com esses filtros."
              : "Os pedidos finalizados no checkout aparecem nesta lista."}
          </p>
        </div>
      ) : (
        <>
          {/* Celular: cartões com o resumo de cada pedido */}
          <ul className="space-y-3 md:hidden">
            {items.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/pedidos/${o.id}`}
                  className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10 transition active:bg-cream/60"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-serif text-2xl leading-none">
                      #{o.number}
                    </span>
                    <OrderStatusBadge status={o.status} />
                  </div>
                  <p className="mt-2.5 truncate text-sm font-medium">
                    {o.customerName}
                  </p>
                  <p className="truncate text-xs text-ink/50">{o.customerEmail}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/60">
                    <span>{formatDateTime(o.createdAt)}</span>
                    <span>{PAYMENT_METHOD_LABELS[o.paymentMethod]}</span>
                    <span>
                      {o.itemCount} {o.itemCount === 1 ? "item" : "itens"}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
                    <span className="font-semibold tabular-nums">
                      {formatPrice(o.total)}
                    </span>
                    <span className="rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-white">
                      Ver pedido
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Computador: tabela completa */}
          <div className="hidden overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/10 md:block">
            <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 text-xs uppercase tracking-wider text-ink/45">
              <tr>
                <th className="px-5 py-3.5 font-medium">Pedido</th>
                <th className="px-5 py-3.5 font-medium">Cliente</th>
                <th className="px-5 py-3.5 font-medium">Data</th>
                <th className="px-5 py-3.5 font-medium">Pagamento</th>
                <th className="px-5 py-3.5 font-medium">Itens</th>
                <th className="px-5 py-3.5 text-right font-medium">Total</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {items.map((o) => (
                <tr key={o.id} className="transition hover:bg-cream/40">
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium">
                    <Link
                      href={`/admin/pedidos/${o.id}`}
                      className="hover:text-rose"
                    >
                      #{o.number}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-xs text-ink/50">{o.customerEmail}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-ink/70">
                    {formatDateTime(o.createdAt)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-ink/70">
                    {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                  </td>
                  <td className="px-5 py-3.5 text-ink/70">{o.itemCount}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold">
                    {formatPrice(o.total)}
                  </td>
                  <td className="px-5 py-3.5">
                    <OrderStatusBadge status={o.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/admin/pedidos/${o.id}`}
                      className="rounded-full border border-ink/15 px-3.5 py-1.5 text-xs transition hover:border-rose hover:text-rose"
                    >
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink/60">
          Mostrando {from}–{to} de {total} {total === 1 ? "pedido" : "pedidos"}
        </p>

        {totalPages > 1 && (
          <nav aria-label="Paginação" className="flex items-center gap-3">
            {page > 1 ? (
              <Link
                href={pageHref(page - 1)}
                className="rounded-full border border-ink/20 bg-white px-4 py-1.5 text-sm transition hover:border-rose hover:text-rose"
              >
                ← Anterior
              </Link>
            ) : (
              <span className="px-4 py-1.5 text-sm text-ink/30">← Anterior</span>
            )}
            <span className="text-sm text-ink/60">
              {page} de {totalPages}
            </span>
            {page < totalPages ? (
              <Link
                href={pageHref(page + 1)}
                className="rounded-full border border-ink/20 bg-white px-4 py-1.5 text-sm transition hover:border-rose hover:text-rose"
              >
                Próxima →
              </Link>
            ) : (
              <span className="px-4 py-1.5 text-sm text-ink/30">Próxima →</span>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

export default function AdminOrdersPage({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-3xl bg-blush" />
        }
      >
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
