"use client";

import { Loader2, Plus } from "lucide-react";
import { useActionState } from "react";
import { claimCouponAction, type FormState } from "@/app/conta/actions";

const initial: FormState = {};

export default function ClaimCouponForm() {
  const [state, action, pending] = useActionState(claimCouponAction, initial);

  return (
    <section className="rounded-2xl bg-gradient-to-br from-blush to-[#f2c6d2]/60 p-5 ring-1 ring-ink/5 sm:p-6">
      <p className="font-serif text-xl">Tem um código de cupom?</p>
      <p className="text-sm text-ink/65">
        Adicione à sua carteira para não perder a validade.
      </p>

      <form action={action} className="mt-4 flex flex-wrap gap-3">
        <input
          name="code"
          required
          maxLength={24}
          autoComplete="off"
          placeholder="Digite o código"
          aria-label="Código do cupom"
          className="min-w-0 flex-1 basis-48 rounded-full border border-ink/10 bg-white px-5 py-3 font-mono text-sm uppercase tracking-wide outline-none transition placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-ink/40 focus:border-rose focus:ring-4 focus:ring-rose/15"
        />
        <button
          type="submit"
          disabled={pending}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:flex-none"
        >
          {pending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          Adicionar
        </button>
      </form>

      {state.error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="mt-3 text-sm text-green-800">
          {state.success}
        </p>
      )}
    </section>
  );
}