"use client";

import { Dices, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { createCoupon, updateCoupon } from "@/app/admin/cupons/actions";
import { Field, inputClass } from "@/components/admin/ui";
import { toDateInput } from "@/lib/utils/format";
import type { CouponDTO } from "@/lib/domain/coupons";

const CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `CUPOM-${Array.from(bytes, (b) => CHARS[b % CHARS.length]).join("")}`;
}

export default function CouponForm({
  coupon,
  onDone,
}: {
  coupon?: CouponDTO; // presente ao editar
  onDone: () => void;
}) {
  const [kind, setKind] = useState<"percent" | "amount">(
    coupon?.amountOff !== null && coupon?.amountOff !== undefined
      ? "amount"
      : "percent",
  );
  const [code, setCode] = useState(coupon?.code ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const today = toDateInput(new Date());

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    const value = Number(String(fd.get("value") ?? "").replace(",", "."));
    const common = {
      code,
      expiresAt: String(fd.get("expiresAt") ?? "") || null,
      maxUses: fd.get("maxUses") ? Number(fd.get("maxUses")) : null,
      isActive: fd.get("isActive") === "on",
    };

    const payload =
      kind === "percent"
        ? { kind, ...common, percent: value }
        : { kind, ...common, amount: Math.round(value * 100) };

    setError(null);
    startTransition(async () => {
      const result = coupon
        ? await updateCoupon(coupon.id, payload)
        : await createCoupon(payload);
      if (result.ok) onDone();
      else setError(result.error);
    });
  }

  const defaultValue =
    kind === "percent"
      ? coupon?.percentOff ?? ""
      : coupon?.amountOff
        ? (coupon.amountOff / 100).toFixed(2)
        : "";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Código" hint="De 3 a 24 letras, números ou hífens.">
        <div className="relative">
          <input
            value={code}
            onChange={(e) =>
              setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))
            }
            required
            maxLength={24}
            placeholder="BEMVINDO10"
            className={`${inputClass} pr-11 font-mono uppercase tracking-wide`}
          />
          <button
            type="button"
            onClick={() => setCode(randomCode())}
            aria-label="Sugerir um código"
            title="Sugerir um código"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/45 transition hover:text-rose"
          >
            <Dices size={18} />
          </button>
        </div>
      </Field>

      <div>
        <span className="mb-1.5 block text-sm font-medium">Tipo de desconto</span>
        <div className="flex rounded-full bg-blush p-1">
          {(
            [
              ["percent", "Porcentagem (%)"],
              ["amount", "Valor fixo (R$)"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setKind(value)}
              className={`flex-1 rounded-full px-3 py-2 text-sm transition ${
                kind === value
                  ? "bg-ink text-white shadow"
                  : "text-ink/70 hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* key: reinicia o campo ao trocar entre % e R$ */}
        <Field label={kind === "percent" ? "Desconto (%)" : "Desconto (R$)"}>
          <input
            key={kind}
            name="value"
            type="number"
            required
            min={kind === "percent" ? 1 : 1}
            max={kind === "percent" ? 100 : undefined}
            step={kind === "percent" ? 1 : 0.01}
            defaultValue={defaultValue}
            className={inputClass}
          />
        </Field>

        <Field label="Válido até" hint="Opcional. Vale até 23:59 desse dia.">
          <input
            name="expiresAt"
            type="date"
            min={coupon ? undefined : today}
            defaultValue={coupon?.expiresAt ? toDateInput(coupon.expiresAt) : ""}
            className={inputClass}
          />
        </Field>

        <Field
          label="Limite de usos"
          hint={
            coupon
              ? `Já usado ${coupon.usesCount} ${coupon.usesCount === 1 ? "vez" : "vezes"}. Vazio = ilimitado.`
              : "Vazio = ilimitado."
          }
        >
          <input
            name="maxUses"
            type="number"
            min={1}
            step={1}
            defaultValue={coupon?.maxUses ?? ""}
            placeholder="∞"
            className={inputClass}
          />
        </Field>

        <label className="flex items-center gap-2 self-center text-sm">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={coupon?.isActive ?? true}
            className="size-4 accent-rose"
          />
          Cupom ativo
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onDone}
          className="rounded-full border border-ink/20 px-6 py-2.5 text-sm transition hover:border-rose hover:text-rose"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-full bg-ink px-7 py-2.5 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          {pending ? "Salvando..." : coupon ? "Salvar alterações" : "Criar cupom"}
        </button>
      </div>
    </form>
  );
}