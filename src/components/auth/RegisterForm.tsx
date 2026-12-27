"use client";

import { IdCard, Loader2, Mail, Phone, User, UserPlus } from "lucide-react";
import { useActionState, useState } from "react";
import { registerAction, type AuthState } from "@/lib/auth/actions";
import { formatCpf } from "@/lib/domain/cpf";
import { formatPhone } from "@/lib/domain/phone";
import { AuthField, authInput } from "./AuthField";
import PasswordField from "./PasswordField";

const initial: AuthState = {};

export default function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(registerAction, initial);
  const [phone, setPhone] = useState(() =>
    formatPhone(state.fields?.phone ?? ""),
  );
  const [cpf, setCpf] = useState(() => formatCpf(state.fields?.cpf ?? ""));
  // Controladas para não se perderem caso a ação devolva erro e o React limpe o form
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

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

      <AuthField label="Nome completo" icon={User}>
        <input
          name="name"
          required
          autoComplete="name"
          placeholder="Seu nome completo"
          defaultValue={state.fields?.name}
          className={`${authInput} pl-10`}
        />
      </AuthField>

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

      <div className="grid gap-5 sm:grid-cols-2">
        <AuthField label="Telefone" icon={Phone}>
          <input
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            inputMode="tel"
            placeholder="(84) 99999-9999"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            className={`${authInput} pl-10`}
          />
        </AuthField>

        <AuthField label="CPF" icon={IdCard}>
          <input
            name="cpf"
            required
            autoComplete="off"
            inputMode="numeric"
            placeholder="000.000.000-00"
            value={cpf}
            onChange={(e) => setCpf(formatCpf(e.target.value))}
            className={`${authInput} pl-10`}
          />
        </AuthField>
      </div>

      <p className="-mt-2 text-xs leading-relaxed text-ink/50">
        Telefone e CPF agilizam seus pedidos, pagamentos e a emissão da nota.
      </p>

      <PasswordField
        autoComplete="new-password"
        hint="Mínimo de 8 caracteres."
        value={password}
        onChange={setPassword}
      />
      <PasswordField
        name="confirm"
        label="Confirmar senha"
        autoComplete="new-password"
        value={confirm}
        onChange={setConfirm}
      />

      <button
        type="submit"
        disabled={pending}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-ink py-3.5 text-sm font-medium text-white shadow-lg shadow-ink/10 transition hover:bg-rose hover:shadow-rose/25 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <UserPlus size={16} />
        )}
        {pending ? "Criando conta..." : "Criar minha conta"}
      </button>
    </form>
  );
}
