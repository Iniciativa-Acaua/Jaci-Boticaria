"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { createUser, updateUser } from "@/app/admin/usuarios/actions";
import { Field, inputClass } from "@/components/admin/ui";
import type { UserDTO } from "@/lib/domain/users";

export default function UserForm({
  user,
  onDone,
}: {
  user?: UserDTO; // presente ao editar
  onDone: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const self = user?.isSelf ?? false;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (key: string) => String(fd.get(key) ?? "");

    // Campos desabilitados não vão no formulário; usa o valor atual
    const role = text("role") || user?.role || "customer";
    const common = { name: text("name"), email: text("email"), phone: text("phone"), role };

    setError(null);
    startTransition(async () => {
      const result = user
        ? await updateUser(user.id, {
            ...common,
            status: text("status") || user.status,
            newPassword: text("password"),
          })
        : await createUser({ ...common, password: text("password") });

      if (result.ok) onDone();
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome completo" className="sm:col-span-2">
          <input
            name="name"
            required
            autoComplete="off"
            defaultValue={user?.name}
            className={inputClass}
          />
        </Field>

        <Field label="E-mail">
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            defaultValue={user?.email}
            className={inputClass}
          />
        </Field>

        <Field label="Telefone (opcional)">
          <input
            name="phone"
            type="tel"
            defaultValue={user?.phone ?? ""}
            placeholder="(84) 99999-9999"
            className={inputClass}
          />
        </Field>

        <Field
          label="Tipo de conta"
          hint={self ? "Você não pode alterar o tipo da sua própria conta." : undefined}
        >
          <select
            name="role"
            defaultValue={user?.role ?? "customer"}
            disabled={self}
            className={inputClass}
          >
            <option value="customer">Usuário</option>
            <option value="admin">Administrador</option>
          </select>
        </Field>

        {user && (
          <Field
            label="Status"
            hint={self ? "Você não pode bloquear a sua própria conta." : undefined}
          >
            <select
              name="status"
              defaultValue={user.status}
              disabled={self}
              className={inputClass}
            >
              <option value="active">Ativo</option>
              <option value="blocked">Bloqueado</option>
            </select>
          </Field>
        )}

        <Field
          label={user ? "Nova senha (opcional)" : "Senha"}
          hint={
            user
              ? "Deixe em branco para manter a atual. Trocar a senha encerra as sessões abertas."
              : "Mínimo de 8 caracteres."
          }
          className="sm:col-span-2"
        >
          <input
            name="password"
            type="password"
            required={!user}
            minLength={8}
            autoComplete="new-password"
            className={inputClass}
          />
        </Field>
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
          {pending ? "Salvando..." : user ? "Salvar alterações" : "Criar usuário"}
        </button>
      </div>
    </form>
  );
}