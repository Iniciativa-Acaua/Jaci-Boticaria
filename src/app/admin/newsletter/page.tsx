import { desc } from "drizzle-orm";
import { Mail } from "lucide-react";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { formatDateTime } from "@/lib/utils/format";

async function Content() {
  await connection();
  const subscribers = await db
    .select({
      id: newsletterSubscribers.id,
      email: newsletterSubscribers.email,
      createdAt: newsletterSubscribers.createdAt,
    })
    .from(newsletterSubscribers)
    .orderBy(desc(newsletterSubscribers.createdAt))
    .limit(500);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">
          Marketing
        </p>
        <h1 className="mt-1 font-serif text-4xl">Newsletter</h1>
        <p className="mt-1 text-sm text-ink/60">
          E-mails cadastrados pelo formulário do rodapé do site.
        </p>
      </header>

      <div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-ink/10 sm:max-w-xs">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blush">
          <Mail size={20} strokeWidth={1.5} className="text-rose" />
        </span>
        <div>
          <p className="text-xs text-ink/55">Inscritos</p>
          <p className="font-serif text-3xl leading-tight">
            {subscribers.length}
          </p>
        </div>
      </div>

      {subscribers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
          <p className="font-serif text-2xl">Nenhum inscrito ainda</p>
          <p className="mt-1 text-sm text-ink/60">
            Quando alguém se cadastrar pela newsletter do rodapé, o e-mail
            aparece aqui.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm ring-1 ring-ink/10">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 text-xs uppercase tracking-wider text-ink/50">
              <tr>
                <th className="px-5 py-3.5 font-medium">E-mail</th>
                <th className="px-5 py-3.5 font-medium">Cadastro</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {subscribers.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3">
                    <a
                      href={`mailto:${s.email}`}
                      className="transition hover:text-rose"
                    >
                      {s.email}
                    </a>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-ink/60">
                    {formatDateTime(s.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminNewsletterPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <Suspense
        fallback={
          <div className="h-[400px] animate-pulse rounded-3xl bg-blush" />
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}
