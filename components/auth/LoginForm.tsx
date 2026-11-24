"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import { loginAction, type AuthState } from "@/lib/auth/actions";
import PasswordField from "./PasswordField";

const initial: AuthState = {};

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);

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

      <PasswordField autoComplete="current-password" />

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}