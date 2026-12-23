"use client";

import { Loader2, MonitorSmartphone } from "lucide-react";
import { useActionState } from "react";
import {
  changePasswordAction,
  signOutOthersAction,
  type FormState,
} from "@/app/conta/actions";
import PasswordField from "@/components/auth/PasswordField";

const initial: FormState = {};

function Message({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
        {state.error}
      </p>
    );
  if (state.success)
    return (
      <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
        {state.success}
      </p>
    );
  return null;
}

export default function SecurityPanel({ sessionCount }: { sessionCount: number }) {
  const [pwState, pwAction, pwPending] = useActionState(changePasswordAction, initial);
  const [outState, outAction, outPending] = useActionState(signOutOthersAction, initial);

  return (
    <div className="space-y-8">
      <form action={pwAction} className="space-y-5">
        <div>
          <h3 className="font-medium">Alterar senha</h3>
          <p className="text-sm text-ink/60">Use uma senha que você não usa em outros sites.</p>
        </div>

        <PasswordField name="current" label="Senha atual" autoComplete="current-password" />
        <PasswordField
          name="next"
          label="Nova senha"
          hint="Mínimo de 8 caracteres."
          autoComplete="new-password"
        />
        <PasswordField name="confirm" label="Confirmar nova senha" autoComplete="new-password" />

        <Message state={pwState} />

        <button
          type="submit"
          disabled={pwPending}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:w-auto"
        >
          {pwPending && <Loader2 size={16} className="animate-spin" />}
          Alterar senha
        </button>
      </form>

      <form action={outAction} className="space-y-4 border-t border-ink/10 pt-8">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush">
            <MonitorSmartphone size={20} strokeWidth={1.5} className="text-rose" />
          </span>
          <div>
            <h3 className="font-medium">Dispositivos conectados</h3>
            <p className="text-sm text-ink/60">
              {sessionCount === 1
                ? "Apenas este dispositivo está conectado."
                : `${sessionCount} dispositivos estão conectados à sua conta.`}
            </p>
          </div>
        </div>

        <Message state={outState} />

        <button
          type="submit"
          disabled={outPending || sessionCount <= 1}
          className="w-full rounded-full border border-ink/20 px-6 py-2.5 text-sm transition hover:border-rose hover:text-rose disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          Sair dos outros dispositivos
        </button>
      </form>
    </div>
  );
}