"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import { registerAction, type AuthState } from "@/lib/auth/actions";
import PasswordField from "./PasswordField";

const initial: AuthState = {};

export default function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(registerAction, initial);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next} />

      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}

      <Field label="Nome">
        <input
          name="name"
          required
          autoComplete="name"
          defaultValue={state.fields?.name}
          className={inputClass}
        />
      </Field>

      <Field label="E-mail">
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.fields?.email}
          className={inputClass}
        />
      </Field>

      <PasswordField autoComplete="new-password" hint="Mínimo de 8 caracteres." />
      <PasswordField
        name="confirm"
        label="Confirmar senha"
        autoComplete="new-password"
      />

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? "Criando conta..." : "Criar conta"}
      </button>
    </form>
  );
}