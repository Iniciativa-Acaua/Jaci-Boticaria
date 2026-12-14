import { Suspense } from "react";
import Link from "next/link";
import CouponFilters from "@/components/admin/coupons/CouponFilters";
import CouponGenerator from "@/components/admin/coupons/CouponGenerator";
import CouponsTable from "@/components/admin/coupons/CouponsTable";
import NewCouponButton from "@/components/admin/coupons/NewCouponButton";
import { COUPON_PAGE_SIZE, getAdminCoupons } from "@/lib/queries/coupon";
import { COUPON_SORTS, PERCENT_PRESETS } from "@/lib/domain/coupons";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const STATUSES = ["ativo", "inativo", "expirado", "esgotado"] as const;

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-ink/10">
      <p className="text-xs uppercase tracking-wider text-ink/50">{label}</p>
      <p className="mt-1 font-serif text-3xl">{value}</p>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;

  const q = one(sp.q)?.trim().slice(0, 40) || undefined;
  const status = STATUSES.find((s) => s === one(sp.status));
  const dParam = one(sp.desconto);
  const discount =
    dParam === "valor"
      ? "valor"
      : PERCENT_PRESETS.find((n) => String(n) === dParam);
  const sort = COUPON_SORTS.find((s) => s.value === one(sp.ordenar))?.value ?? "recentes";
  const page = Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1);

  const { items, total, totalPages, stats } = await getAdminCoupons({
    q,
    status,
    discount,
    sort,
    page,
  });

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (dParam && discount) p.set("desconto", String(discount));
    if (sort !== "recentes") p.set("ordenar", sort);
    if (n > 1) p.set("page", String(n));
    const qs = p.toString();
    return qs ? `/admin/cupons?${qs}` : "/admin/cupons";
  };

  const filtered = Boolean(q || status || discount);
  const from = total === 0 ? 0 : (page - 1) * COUPON_PAGE_SIZE + 1;
  const to = Math.min(page * COUPON_PAGE_SIZE, total);

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Promoções
          </p>
          <h1 className="mt-1 font-serif text-4xl">Cupons de desconto</h1>
          <p className="mt-1 text-sm text-ink/60">
            Crie cupons aleatórios ou personalize as suas ofertas.
          </p>
        </div>
        <NewCouponButton />
      </header>

      <div className="grid grid-cols-3 gap-4">
        <Stat label="Ativos" value={stats.active} />
        <Stat label="Expirados" value={stats.expired} />
        <Stat label="Usos totais" value={stats.uses} />
      </div>

      <CouponGenerator />

      <section className="rounded-3xl bg-white/60 p-5 ring-1 ring-ink/10 sm:p-8">
        <div className="mb-5">
          <h2 className="font-serif text-2xl">Seus cupons</h2>
          <p className="text-sm text-ink/60">
            Visualize, filtre e gerencie todos os cupons criados.
          </p>
        </div>

        <CouponFilters />

        <div className="mt-6">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-ink/15 bg-white px-6 py-16 text-center">
              <p className="font-serif text-2xl">Nenhum cupom por aqui</p>
              <p className="mt-1 text-sm text-ink/60">
                {filtered
                  ? "Nenhum cupom combina com esses filtros."
                  : "Gere o primeiro cupom no cartão acima."}
              </p>
            </div>
          ) : (
            <CouponsTable items={items} />
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-ink/60">
            Mostrando {from}–{to} de {total} {total === 1 ? "cupom" : "cupons"}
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
      </section>
    </div>
  );
}

export default function AdminCouponsPage({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-blush" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}