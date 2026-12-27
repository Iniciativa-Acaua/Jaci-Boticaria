"use client";

import { Check, Loader2 } from "lucide-react";
import { useActionState, useState } from "react";
import { updateProfileAction, type FormState } from "@/app/conta/actions";
import { Field, inputClass } from "@/components/admin/ui";
import { formatCpf } from "@/lib/domain/cpf";
import AvatarUploader from "./AvatarUploader";

const initial: FormState = {};

export default function ProfileForm({
  profile,
}: {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    cpf: string | null;
    avatarUrl: string | null;
  };
}) {
  const [state, action, pending] = useActionState(updateProfileAction, initial);
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [cpf, setCpf] = useState(profile.cpf ? formatCpf(profile.cpf) : "");

  const emailChanged = email.trim().toLowerCase() !== profile.email;

  return (
    <div className="space-y-8">
      <AvatarUploader userId={profile.id} name={profile.name} avatarUrl={profile.avatarUrl} />

      <form action={action} className="space-y-5 border-t border-ink/10 pt-8">
        <Field label="Nome completo">
          <input
            name="name"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="E-mail">
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </Field>

        {emailChanged && (
          <Field label="Senha atual" hint="Confirme sua senha para trocar o e-mail.">
            <input
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
              className={inputClass}
            />
          </Field>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Telefone (opcional)">
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(84) 99999-9999"
              className={inputClass}
            />
          </Field>

          <Field label="CPF (opcional)" hint="Agiliza pagamentos e a nota fiscal.">
            <input
              name="cpf"
              autoComplete="off"
              inputMode="numeric"
              value={cpf}
              onChange={(e) => setCpf(formatCpf(e.target.value))}
              placeholder="000.000.000-00"
              className={inputClass}
            />
          </Field>
        </div>

        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
            {state.success}
          </p>
        )}

        <div className="flex sm:justify-end">
          <button
            type="submit"
            disabled={pending}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:w-auto"
          >
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            {pending ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </form>
    </div>
  );
}
