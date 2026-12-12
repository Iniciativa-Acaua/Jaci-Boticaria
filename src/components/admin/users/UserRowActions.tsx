"use client";

import { Ban, CheckCircle2, Eye, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import {
  deleteUser,
  toggleUserBlocked,
  type ActionResult,
} from "@/app/admin/usuarios/actions";
import Avatar from "@/components/ui/Avatar";
import Modal from "@/components/admin/Modal";
import { formatDate } from "@/lib/utils/format";
import type { UserDTO } from "@/lib/domain/users";
import { RoleBadge, UserStatusBadge } from "./UserBadges";
import UserForm from "./UserForm";

const iconBtn =
  "flex size-9 items-center justify-center rounded-full transition hover:bg-blush disabled:cursor-not-allowed disabled:opacity-30";
const textBtn =
  "flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-xs transition hover:border-rose hover:text-rose";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-ink/10 py-3 text-sm last:border-0">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export default function UserRowActions({ user }: { user: UserDTO }) {
  const [viewing, setViewing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  const blocked = user.status === "blocked";

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={() => setViewing(true)} className={textBtn}>
          <Eye size={14} /> Ver
        </button>
        <button type="button" onClick={() => setEditing(true)} className={textBtn}>
          <Pencil size={14} /> Editar
        </button>

        <button
          type="button"
          disabled={pending || user.isSelf}
          onClick={() => run(() => toggleUserBlocked(user.id))}
          aria-label={blocked ? "Desbloquear conta" : "Bloquear conta"}
          title={user.isSelf ? "Não disponível para a sua conta" : blocked ? "Desbloquear" : "Bloquear"}
          className={`${iconBtn} ${blocked ? "text-green-600" : "text-ink/50"}`}
        >
          {blocked ? <CheckCircle2 size={16} /> : <Ban size={16} />}
        </button>

        <button
          type="button"
          disabled={pending || user.isSelf}
          onClick={() => {
            if (
              window.confirm(
                `Excluir a conta de ${user.name}? Essa ação não pode ser desfeita.`,
              )
            ) {
              run(() => deleteUser(user.id));
            }
          }}
          aria-label={`Excluir ${user.name}`}
          title={user.isSelf ? "Não disponível para a sua conta" : "Excluir"}
          className={`${iconBtn} text-red-500 hover:bg-red-50`}
        >
          <Trash2 size={16} />
        </button>
      </div>

      {error && (
        <p role="alert" className="max-w-64 text-right text-xs text-red-600">
          {error}
        </p>
      )}

      <Modal open={viewing} onClose={() => setViewing(false)} title="Detalhes do usuário">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} src={user.avatarUrl} size={64} />
          <div className="min-w-0">
            <p className="truncate font-serif text-xl">{user.name}</p>
            <p className="truncate text-sm text-ink/60">{user.email}</p>
          </div>
        </div>

        <dl className="mt-4">
          <Detail label="ID">#{user.number}</Detail>
          <Detail label="Tipo">
            <RoleBadge role={user.role} />
          </Detail>
          <Detail label="Status">
            <UserStatusBadge status={user.status} />
          </Detail>
          <Detail label="Telefone">{user.phone ?? "—"}</Detail>
          <Detail label="Cadastro">{formatDate(user.createdAt)}</Detail>
          <Detail label="Pedidos">{user.ordersCount}</Detail>
        </dl>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setViewing(false);
              setEditing(true);
            }}
            className="rounded-full border border-ink/20 px-6 py-2.5 text-sm transition hover:border-rose hover:text-rose"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setViewing(false)}
            className="rounded-full bg-ink px-7 py-2.5 text-sm font-medium text-white transition hover:bg-rose"
          >
            Fechar
          </button>
        </div>
      </Modal>

      <Modal open={editing} onClose={() => setEditing(false)} title="Editar usuário">
        <UserForm user={user} onDone={() => setEditing(false)} />
      </Modal>
    </div>
  );
}