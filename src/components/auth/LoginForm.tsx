"use client";

import { Loader2, LogIn, Mail } from "lucide-react";
import { useActionState } from "react";
import { loginAction, type AuthState } from "@/lib/auth/actions";
import { AuthField, authInput } from "./AuthField";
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
          className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}

      <AuthField label="E-mail" icon={Mail}>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="voce@email.com"
          defaultValue={state.fields?.email}
          className={`${authInput} pl-10`}
        />
      </AuthField>

      <PasswordField autoComplete="current-password" />

      <button
        type="submit"
        disabled={pending}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-medium text-white shadow-lg shadow-ink/10 transition hover:bg-rose hover:shadow-rose/25 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <LogIn size={16} />
        )}
        {pending ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
