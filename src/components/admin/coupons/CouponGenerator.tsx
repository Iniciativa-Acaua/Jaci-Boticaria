"use client";

import {
  CalendarDays,
  Dices,
  Info,
  Loader2,
  Percent,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useState, useTransition } from "react";
import {
  generateCoupon,
  type GeneratedCoupon,
} from "@/app/admin/cupons/actions";
import { inputClass } from "@/components/admin/ui";
import CopyButton from "@/components/admin/CopyButton";
import { formatDate } from "@/lib/utils/format";
import {
  EXPIRATION_OPTIONS,
  PERCENT_PRESETS,
  USAGE_OPTIONS,
} from "@/lib/domain/coupons";

export default function CouponGenerator() {
  const [selected, setSelected] = useState<number | null>(20);
  const [custom, setCustom] = useState("");
  const [days, setDays] = useState("30");
  const [uses, setUses] = useState("");
  const [result, setResult] = useState<GeneratedCoupon | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // O campo "outro valor" tem prioridade sobre os botões
  const percent = custom !== "" ? Number(custom) : selected;
  const valid =
    percent !== null && Number.isInteger(percent) && percent >= 1 && percent <= 100;

  function handleGenerate() {
    if (!valid) {
      setError("Escolha ou digite uma porcentagem entre 1 e 100");
      return;
    }
    setError(null);

    startTransition(async () => {
      const res = await generateCoupon({
        percent,
        days: days ? Number(days) : null,
        maxUses: uses ? Number(uses) : null,
      });
      if (res.ok) setResult(res.coupon);
      else setError(res.error);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
      {/* ── Gerar ── */}
      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/10 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-blush">
            <Dices size={22} strokeWidth={1.4} className="text-rose" />
          </span>
          <div>
            <h2 className="font-serif text-2xl">Gerar cupom aleatório</h2>
            <p className="text-sm text-ink/60">
              Escolha o desconto e a validade. O código é criado na hora.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm font-medium">Desconto</p>
          <div className="flex flex-wrap gap-2">
            {PERCENT_PRESETS.map((p) => {
              const active = custom === "" && selected === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setCustom("");
                  }}
                  aria-pressed={active}
                  className={`min-w-16 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? "border-ink bg-ink text-white shadow"
                      : "border-ink/15 bg-cream/50 hover:border-rose hover:text-rose"
                  }`}
                >
                  {p}%
                </button>
              );
            })}

            <label
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-sm transition focus-within:border-rose focus-within:ring-4 focus-within:ring-rose/15 ${
                custom !== "" ? "border-ink bg-white" : "border-ink/15 bg-cream/50"
              }`}
            >
              <Percent size={14} className="text-ink/45" />
              <input
                type="number"
                min={1}
                max={100}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Outro valor"
                aria-label="Outra porcentagem de desconto"
                className="w-24 bg-transparent outline-none placeholder:text-ink/40"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <CalendarDays size={15} className="text-ink/50" /> Tempo de expiração
            </span>
            <select
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className={inputClass}
            >
              {EXPIRATION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <Ticket size={15} className="text-ink/50" /> Limite de usos
            </span>
            <select
              value={uses}
              onChange={(e) => setUses(e.target.value)}
              className={inputClass}
            >
              {USAGE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleGenerate}
          disabled={pending}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-8 py-3.5 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:w-auto"
        >
          {pending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Sparkles size={16} />
          )}
          {pending ? "Gerando..." : "Gerar cupom"}
        </button>
      </section>

      {/* ── Resultado ── */}
      <section className="relative flex flex-col justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-ink to-[#3a1522] p-6 text-white sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 size-44 rounded-full bg-rose/20 blur-3xl"
        />

        {result ? (
          <div className="relative text-center">
            <p className="flex items-center justify-center gap-2 font-serif text-2xl">
              <Ticket size={22} className="text-rose" /> Seu cupom gerado!
            </p>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-rose px-5 py-4">
              <span className="truncate font-mono text-xl font-bold tracking-wider sm:text-2xl">
                {result.code}
              </span>
              <CopyButton
                text={result.code}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 transition hover:bg-rose"
              />
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
              <span className="rounded-full bg-white/10 px-3.5 py-1.5">
                {result.percentOff}% de desconto
              </span>
              <span className="rounded-full bg-white/10 px-3.5 py-1.5">
                {result.expiresAt
                  ? `Expira em ${formatDate(result.expiresAt)}`
                  : "Sem expiração"}
              </span>
              <span className="rounded-full bg-white/10 px-3.5 py-1.5">
                {result.maxUses
                  ? `${result.maxUses} ${result.maxUses === 1 ? "uso" : "usos"}`
                  : "Usos ilimitados"}
              </span>
            </div>

            <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-white/60">
              <Info size={14} /> O cupom já está salvo na lista abaixo.
            </p>
          </div>
        ) : (
          <div className="relative text-center text-white/70">
            <Ticket size={44} strokeWidth={1} className="mx-auto text-rose" />
            <p className="mt-3 font-serif text-2xl text-white">Seu cupom aparece aqui</p>
            <p className="mt-1 text-sm">
              Escolha um desconto e clique em &ldquo;Gerar cupom&rdquo;.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}