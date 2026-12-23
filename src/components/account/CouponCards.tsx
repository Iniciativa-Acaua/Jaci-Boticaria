import { Ticket } from "lucide-react";
import { formatDate, formatPrice } from "@/lib/utils/format";
import type { CouponDTO } from "@/lib/domain/coupons";
import type { UsedCouponDTO } from "@/lib/queries/account";
import StatusBadge from "@/components/admin/coupons/StatusBadge";
import CopyPill from "./CopyPill";

const headline = (c: { percentOff: number | null; amountOff: number | null }) =>
  c.percentOff !== null ? `${c.percentOff}% OFF` : `${formatPrice(c.amountOff ?? 0)} OFF`;

function describe(c: CouponDTO) {
  if (c.maxUses === 1) return "Uso único em toda a loja";
  if (c.maxUses !== null) return `Em toda a loja · ${Math.max(c.maxUses - c.usesCount, 0)} restantes`;
  return "Em toda a loja";
}

// Cupom da carteira (disponível ou expirado)
export function WalletCouponCard({ coupon }: { coupon: CouponDTO }) {
  const available = coupon.status === "ativo";

  return (
    <article
      className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10 ${
        available ? "" : "opacity-75"
      }`}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-blush">
          <Ticket size={22} strokeWidth={1.4} className="text-rose" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-2xl leading-tight">{headline(coupon)}</p>
          <p className="truncate text-xs text-ink/60">{describe(coupon)}</p>
        </div>
        {!available && <StatusBadge status={coupon.status} />}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className="flex-1 truncate rounded-lg border-2 border-dashed border-rose/50 bg-rose/5 px-3 py-2 text-center font-mono text-sm font-bold tracking-wider">
          {coupon.code}
        </span>
        {available && <CopyPill text={coupon.code} />}
      </div>

      <p className="mt-3 text-xs text-ink/55">
        {coupon.expiresAt ? `Válido até: ${formatDate(coupon.expiresAt)}` : "Sem data de expiração"}
      </p>
    </article>
  );
}

// Cupom já usado em um pedido
export function UsedCouponCard({ used }: { used: UsedCouponDTO }) {
  return (
    <article className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-green-50">
          <Ticket size={22} strokeWidth={1.4} className="text-green-600" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-2xl leading-tight">{headline(used)}</p>
          <p className="truncate text-xs text-ink/60">Pedido #{used.orderNumber}</p>
        </div>
      </div>

      <p className="mt-4 truncate rounded-lg bg-cream px-3 py-2 text-center font-mono text-sm font-bold tracking-wider text-ink/60">
        {used.code}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-ink/55">
        <span>Usado em {formatDate(used.usedAt)}</span>
        <span className="font-medium text-green-700">
          Economizou {formatPrice(used.discount)}
        </span>
      </div>
    </article>
  );
}