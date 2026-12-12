"use client";

import { Eye, Pencil, Power, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import {
  deleteCoupon,
  toggleCouponActive,
  type ActionResult,
} from "@/app/admin/cupons/actions";
import CopyButton from "@/components/admin/CopyButton";
import Modal from "@/components/admin/Modal";
import { formatDateTime, formatDate } from "@/lib/utils/format";
import { formatDiscount, type CouponDTO } from "@/lib/domain/coupons";
import CouponForm from "./CouponForm";
import StatusBadge from "./StatusBadge";

const iconBtn =
  "flex size-9 items-center justify-center rounded-full transition hover:bg-blush disabled:opacity-40";
const textBtn =
  "flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-xs transition hover:border-rose hover:text-rose";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-ink/10 py-3 text-sm last:border-0">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export default function CouponRowActions({ coupon }: { coupon: CouponDTO }) {
  const [viewing, setViewing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => setViewing(true)} className={textBtn}>
          <Eye size={14} /> Ver
        </button>
        <button type="button" onClick={() => setEditing(true)} className={textBtn}>
          <Pencil size={14} /> Editar
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => toggleCouponActive(coupon.id))}
          aria-label={coupon.isActive ? "Desativar cupom" : "Ativar cupom"}
          title={coupon.isActive ? "Desativar" : "Ativar"}
          className={`${iconBtn} ${coupon.isActive ? "text-green-600" : "text-ink/40"}`}
        >
          <Power size={16} />
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (
              window.confirm(
                `Excluir o cupom ${coupon.code}? Essa ação não pode ser desfeita.`,
              )
            ) {
              run(() => deleteCoupon(coupon.id));
            }
          }}
          aria-label={`Excluir ${coupon.code}`}
          title="Excluir"
          className={`${iconBtn} text-red-500 hover:bg-red-50`}
        >
          <Trash2 size={16} />
        </button>
      </div>

      {error && (
        <p role="alert" className="max-w-64 text-right text-xs text-red-600">
          {error}
        </p>
      )}

      <Modal open={viewing} onClose={() => setViewing(false)} title="Detalhes do cupom">
        <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-rose px-5 py-4">
          <span className="truncate font-mono text-xl font-bold tracking-wider">
            {coupon.code}
          </span>
          <CopyButton
            text={coupon.code}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blush text-ink transition hover:bg-rose hover:text-white"
          />
        </div>

        <dl className="mt-4">
          <Detail label="Desconto">{formatDiscount(coupon)}</Detail>
          <Detail label="Status">
            <StatusBadge status={coupon.status} />
          </Detail>
          <Detail label="Expira em">
            {coupon.expiresAt ? formatDateTime(coupon.expiresAt) : "Sem expiração"}
          </Detail>
          <Detail label="Utilizações">
            {coupon.usesCount} / {coupon.maxUses ?? "∞"}
          </Detail>
          <Detail label="Criado em">{formatDate(coupon.createdAt)}</Detail>
        </dl>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setViewing(false);
              setEditing(true);
            }}
            className="rounded-full border border-ink/20 px-6 py-2.5 text-sm transition hover:border-rose hover:text-rose"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setViewing(false)}
            className="rounded-full bg-ink px-7 py-2.5 text-sm font-medium text-white transition hover:bg-rose"
          >
            Fechar
          </button>
        </div>
      </Modal>

      <Modal open={editing} onClose={() => setEditing(false)} title="Editar cupom">
        <CouponForm coupon={coupon} onDone={() => setEditing(false)} />
      </Modal>
    </div>
  );
}