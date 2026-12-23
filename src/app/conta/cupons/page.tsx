import { Ticket } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import ClaimCouponForm from "@/components/account/ClaimCouponForm";
import {
  UsedCouponCard,
  WalletCouponCard,
} from "@/components/account/CouponCards";
import { requireUser } from "@/lib/auth/guard";
import { getUsedCoupons, getWallet } from "@/lib/queries/account";

type Props = { searchParams: Promise<{ aba?: string | string[] }> };

const TABS = ["disponiveis", "utilizados", "expirados"] as const;

async function Content({ searchParams }: Props) {
  const user = await requireUser("/conta/cupons");
  const [{ aba }, wallet, used] = await Promise.all([
    searchParams,
    getWallet(user.id),
    getUsedCoupons(user.id),
  ]);

  const tab = TABS.find((t) => t === (Array.isArray(aba) ? aba[0] : aba)) ?? "disponiveis";

  const available = wallet.filter((c) => c.status === "ativo");
  const expired = wallet.filter((c) => c.status !== "ativo");

  const tabs = [
    { key: "disponiveis", label: "Disponíveis", count: available.length },
    { key: "utilizados", label: "Utilizados", count: used.length },
    { key: "expirados", label: "Expirados", count: expired.length },
  ] as const;

  const empty = {
    disponiveis: "Você ainda não tem cupons disponíveis. Adicione um código acima.",
    utilizados: "Quando você usar um cupom em um pedido, ele aparece aqui.",
    expirados: "Nenhum cupom expirado, esgotado ou desativado.",
  }[tab];

  const count = { disponiveis: available.length, utilizados: used.length, expirados: expired.length }[tab];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">Promoções</p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Meus cupons</h1>
        <p className="mt-1 text-sm text-ink/60">
          Veja todos os seus cupons e acompanhe seu uso.
        </p>
      </header>

      <ClaimCouponForm />

      <nav aria-label="Filtrar cupons" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === "disponiveis" ? "/conta/cupons" : `/conta/cupons?aba=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition sm:px-5 sm:py-2 sm:text-sm ${
              tab === t.key
                ? "border-ink bg-ink text-white shadow"
                : "border-ink/15 bg-white hover:border-rose hover:text-rose"
            }`}
          >
            {t.label} ({t.count})
          </Link>
        ))}
      </nav>

      {count === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-16 text-center">
          <Ticket size={44} strokeWidth={1} className="text-rose" />
          <p className="mt-3 max-w-sm text-sm text-ink/65">{empty}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {tab === "disponiveis" &&
            available.map((c) => <WalletCouponCard key={c.id} coupon={c} />)}
          {tab === "expirados" &&
            expired.map((c) => <WalletCouponCard key={c.id} coupon={c} />)}
          {tab === "utilizados" &&
            used.map((u) => <UsedCouponCard key={u.orderId} used={u} />)}
        </div>
      )}
    </div>
  );
}

export default function MyCouponsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-[500px] animate-pulse rounded-3xl bg-blush" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}