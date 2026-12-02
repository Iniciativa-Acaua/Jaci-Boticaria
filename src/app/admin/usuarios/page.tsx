import { Ban, UserCheck, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import NewUserButton from "@/components/admin/users/NewUserButton";
import UserFilters from "@/components/admin/users/UserFilters";
import UsersTable from "@/components/admin/users/UsersTable";
import { USER_PAGE_SIZE, getAdminUsers } from "@/lib/user-queries";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function Stat({
  label,
  value,
  Icon,
}: {
  label: string;
  value: number;
  Icon: typeof Users;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-ink/10">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blush">
        <Icon size={20} strokeWidth={1.5} className="text-rose" />
      </span>
      <div>
        <p className="text-xs text-ink/55">{label}</p>
        <p className="font-serif text-3xl leading-tight">{value}</p>
      </div>
    </div>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;

  const q = one(sp.q)?.trim().slice(0, 60) || undefined;
  const statusParam = one(sp.status);
  const status =
    statusParam === "ativo" ? "active" : statusParam === "bloqueado" ? "blocked" : undefined;
  const tipoParam = one(sp.tipo);
  const role =
    tipoParam === "admin" ? "admin" : tipoParam === "usuario" ? "customer" : undefined;
  const page = Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1);

  const { items, total, totalPages, stats } = await getAdminUsers({
    q,
    status,
    role,
    page,
  });

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", statusParam!);
    if (role) p.set("tipo", tipoParam!);
    if (n > 1) p.set("page", String(n));
    const qs = p.toString();
    return qs ? `/admin/usuarios?${qs}` : "/admin/usuarios";
  };

  const filtered = Boolean(q || status || role);
  const from = total === 0 ? 0 : (page - 1) * USER_PAGE_SIZE + 1;
  const to = Math.min(page * USER_PAGE_SIZE, total);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Pessoas
          </p>
          <h1 className="mt-1 font-serif text-4xl">Usuários</h1>
          <p className="mt-1 text-sm text-ink/60">
            Visualize, edite e gerencie todas as contas da loja.
          </p>
        </div>
        <NewUserButton />
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total de usuários" value={stats.total} Icon={Users} />
        <Stat label="Usuários ativos" value={stats.active} Icon={UserCheck} />
        <Stat label="Bloqueados" value={stats.blocked} Icon={Ban} />
        <Stat label="Novos este mês" value={stats.newThisMonth} Icon={UserPlus} />
      </div>

      <UserFilters />

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
          <p className="font-serif text-2xl">Nenhum usuário por aqui</p>
          <p className="mt-1 text-sm text-ink/60">
            {filtered ? "Nenhuma conta combina com esses filtros." : "Ainda não há contas."}
          </p>
        </div>
      ) : (
        <UsersTable items={items} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink/60">
          Mostrando {from}–{to} de {total} {total === 1 ? "usuário" : "usuários"}
        </p>

        {totalPages > 1 && (
          <nav aria-label="Paginação" className="flex items-center gap-3">
            {page > 1 ? (
              <Link
                href={pageHref(page - 1)}
                className="rounded-full border border-ink/20 bg-white px-4 py-1.5 text-sm transition hover:border-rose hover:text-rose"
              >
                ← Anterior
              </Link>
            ) : (
              <span className="px-4 py-1.5 text-sm text-ink/30">← Anterior</span>
            )}
            <span className="text-sm text-ink/60">
              {page} de {totalPages}
            </span>
            {page < totalPages ? (
              <Link
                href={pageHref(page + 1)}
                className="rounded-full border border-ink/20 bg-white px-4 py-1.5 text-sm transition hover:border-rose hover:text-rose"
              >
                Próxima →
              </Link>
            ) : (
              <span className="px-4 py-1.5 text-sm text-ink/30">Próxima →</span>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

export default function AdminUsuariosPage({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-blush" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}