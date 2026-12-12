import { Calendar } from "lucide-react";
import { formatDateTime } from "@/lib/utils/format";
import { formatDiscount, type CouponDTO } from "@/lib/domain/coupons";
import CouponRowActions from "./CouponRowActions";
import StatusBadge from "./StatusBadge";

export default function CouponsTable({ items }: { items: CouponDTO[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-ink/10">
      <table className="w-full min-w-[820px] text-left text-sm">
        <thead className="border-b border-ink/10 bg-blush/50 text-xs uppercase tracking-wider text-ink/55">
          <tr>
            <th className="px-4 py-3 font-medium">Código</th>
            <th className="px-4 py-3 font-medium">Desconto</th>
            <th className="px-4 py-3 font-medium">Expira em</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Utilizações</th>
            <th className="px-4 py-3 text-right font-medium">Ações</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-ink/10">
          {items.map((c) => (
            <tr key={c.id} className={c.status === "ativo" ? "" : "bg-ink/[0.03]"}>
              <td className="px-4 py-3 font-mono font-semibold tracking-wide">
                {c.code}
              </td>

              <td className="px-4 py-3">
                <span className="rounded-full bg-rose/15 px-2.5 py-1 text-xs font-semibold text-rose">
                  {formatDiscount(c)}
                </span>
              </td>

              <td className="px-4 py-3 text-ink/75">
                {c.expiresAt ? (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={14} className="text-ink/40" />
                    {formatDateTime(c.expiresAt)}
                  </span>
                ) : (
                  <span className="text-ink/45">Sem expiração</span>
                )}
              </td>

              <td className="px-4 py-3">
                <StatusBadge status={c.status} />
              </td>

              <td className="px-4 py-3 tabular-nums text-ink/75">
                {c.usesCount} / {c.maxUses ?? "∞"}
              </td>

              <td className="px-4 py-3">
                <CouponRowActions coupon={c} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}