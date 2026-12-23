"use client";

import { Download, Loader2, TriangleAlert } from "lucide-react";
import { useActionState, useState } from "react";
import { deleteAccountAction, type FormState } from "@/app/conta/actions";
import { Field, inputClass } from "@/components/admin/ui";

const initial: FormState = {};

export default function PrivacyPanel() {
  const [state, action, pending] = useActionState(deleteAccountAction, initial);
  const [confirmed, setConfirmed] = useState(false);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 px-5 py-4">
        <div>
          <h3 className="font-medium">Baixar meus dados</h3>
          <p className="text-sm text-ink/60">
            Receba uma cópia dos seus dados, pedidos e cupons em um arquivo.
          </p>
        </div>
        <a
          href="/conta/exportar"
          download
          className="flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm transition hover:border-rose hover:text-rose sm:w-auto"
        >
          <Download size={16} /> Baixar
        </a>
      </div>

      <form
        action={action}
        className="space-y-4 rounded-2xl border border-red-200 bg-red-50/50 p-5"
      >
        <div className="flex items-start gap-3">
          <TriangleAlert size={22} className="mt-0.5 shrink-0 text-red-600" />
          <div>
            <h3 className="font-medium text-red-800">Excluir minha conta</h3>
            <p className="text-sm text-red-900/70">
              Seus dados, endereços, favoritos e cupons serão apagados. Essa ação não pode ser
              desfeita. Contas com pedidos não podem ser excluídas por aqui.
            </p>
          </div>
        </div>

        <Field label="Digite sua senha para confirmar">
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className={inputClass}
          />
        </Field>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="size-4 accent-red-600"
          />
          Entendo que essa ação é permanente
        </label>

        {state.error && (
          <p role="alert" className="rounded-lg bg-white px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={!confirmed || pending}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          Excluir minha conta
        </button>
      </form>
    </div>
  );
}