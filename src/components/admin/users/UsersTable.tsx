import Avatar from "@/components/ui/Avatar";
import { formatDate } from "@/lib/utils/format";
import type { UserDTO } from "@/lib/domain/users";
import { RoleBadge, UserStatusBadge } from "./UserBadges";
import UserRowActions from "./UserRowActions";

export default function UsersTable({ items }: { items: UserDTO[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-ink/10">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="border-b border-ink/10 bg-blush/50 text-xs uppercase tracking-wider text-ink/55">
          <tr>
            <th className="px-4 py-3 font-medium">ID</th>
            <th className="px-4 py-3 font-medium">Nome</th>
            <th className="px-4 py-3 font-medium">E-mail</th>
            <th className="px-4 py-3 font-medium">Tipo</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Cadastro</th>
            <th className="px-4 py-3 text-right font-medium">Ações</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-ink/10">
          {items.map((u) => (
            <tr key={u.id} className={u.status === "active" ? "" : "bg-ink/[0.03]"}>
              <td className="px-4 py-3 font-mono text-xs text-ink/60">#{u.number}</td>

              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} src={u.avatarUrl} size={36} />
                  <span className="font-medium">
                    {u.name}
                    {u.isSelf && (
                      <span className="ml-2 text-xs font-normal text-ink/45">(você)</span>
                    )}
                  </span>
                </div>
              </td>

              <td className="px-4 py-3 text-ink/75">{u.email}</td>

              <td className="px-4 py-3">
                <RoleBadge role={u.role} />
              </td>

              <td className="px-4 py-3">
                <UserStatusBadge status={u.status} />
              </td>

              <td className="px-4 py-3 tabular-nums text-ink/75">
                {formatDate(u.createdAt)}
              </td>

              <td className="px-4 py-3">
                <UserRowActions user={u} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}