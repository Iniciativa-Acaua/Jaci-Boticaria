import { Inbox, MailWarning, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import MessageCard from "@/components/admin/messages/MessageCard";
import { MESSAGE_PAGE_SIZE, getAdminMessages } from "@/lib/message-queries";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Content({ searchParams }: Props) {
  const sp = await searchParams;

  const q = one(sp.q)?.trim().slice(0, 60) || undefined;
  const unreadOnly = one(sp.filtro) === "nao-lidas";
  const page = Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1);

  const { items, total, totalPages, stats } = await getAdminMessages({
    q,
    unreadOnly,
    page,
  });

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (unreadOnly) p.set("filtro", "nao-lidas");
    if (n > 1) p.set("page", String(n));
    const qs = p.toString();
    return qs ? `/admin/mensagens?${qs}` : "/admin/mensagens";
  };

  const filtered = Boolean(q || unreadOnly);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">Atendimento</p>
        <h1 className="mt-1 font-serif text-4xl">Mensagens</h1>
        <p className="mt-1 text-sm text-ink/60">
          Mensagens enviadas pelo formulário de contato da loja.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4">
        {[
          { label: "Não lidas", value: stats.unread, Icon: MailWarning },
          { label: "Total recebido", value: stats.total, Icon: Inbox },
        ].map(({ label, value, Icon }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-ink/10"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blush">
              <Icon size={20} strokeWidth={1.5} className="text-rose" />
            </span>
            <div>
              <p className="text-xs text-ink/55">{label}</p>
              <p className="font-serif text-3xl leading-tight">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Formulário comum (GET): funciona sem JavaScript */}
      <form className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-56 flex-1 items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2.5 focus-within:border-rose focus-within:ring-4 focus-within:ring-rose/15">
          <Search size={16} className="text-ink/45" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por nome, e-mail ou texto"
            aria-label="Buscar mensagens"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
          />
        </div>

        <select
          name="filtro"
          defaultValue={unreadOnly ? "nao-lidas" : ""}
          aria-label="Filtro"
          className="rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-rose focus:ring-4 focus:ring-rose/15"
        >
          <option value="">Todas</option>
          <option value="nao-lidas">Somente não lidas</option>
        </select>

        <button
          type="submit"
          className="rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm transition hover:border-rose hover:text-rose"
        >
          Filtrar
        </button>

        {filtered && (
          <Link href="/admin/mensagens" className="text-sm text-rose hover:underline">
            Limpar
          </Link>
        )}
      </form>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
          <p className="font-serif text-2xl">Nenhuma mensagem por aqui</p>
          <p className="mt-1 text-sm text-ink/60">
            {filtered
              ? "Nada combina com esse filtro."
              : "Quando alguém escrever pelo formulário de contato, a mensagem aparece aqui."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <MessageCard key={m.id} message={m} />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink/60">
          {total === 0
            ? "0 mensagens"
            : `Mostrando ${(page - 1) * MESSAGE_PAGE_SIZE + 1}–${Math.min(page * MESSAGE_PAGE_SIZE, total)} de ${total}`}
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

export default function AdminMensagensPage({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-3xl bg-blush" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}