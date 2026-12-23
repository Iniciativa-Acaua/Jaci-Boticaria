import { FlaskRound, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminNav from "@/components/admin/AdminNav";
import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadMessageCount } from "@/lib/queries/message";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) redirect("/entrar?next=/admin");

  if (user.role !== "admin") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
        <ShieldAlert size={48} strokeWidth={1.2} className="text-rose" />
        <h1 className="mt-4 font-serif text-3xl">Acesso restrito</h1>
        <p className="mt-2 text-sm text-ink/60">
          Sua conta não tem permissão para acessar o painel.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
        >
          Voltar para a loja
        </Link>
      </div>
    );
  }

  const unread = await getUnreadMessageCount();

  return (
    <>
      <header className="sticky top-0 z-20 bg-ink text-white shadow-lg shadow-ink/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4">
          <Link
            href="/admin"
            aria-label="Ir para o dashboard"
            className="flex shrink-0 items-center gap-2.5 rounded-full pr-1 transition hover:opacity-85"
          >
            <FlaskRound size={26} strokeWidth={1.3} className="text-rose" />
            <span className="font-serif text-xl">Essência</span>
            <span className="hidden rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-white/70 sm:inline">
              Painel
            </span>
          </Link>

          <AdminNav userName={user.name} unread={unread} />
        </div>
      </header>

      {/* Respiro embaixo para a barra flutuante do celular não cobrir o conteúdo */}
      <div className="pb-24 lg:pb-0">{children}</div>
    </>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-blush/50">
      <Suspense fallback={<div className="h-16 bg-ink" />}>
        <AdminGuard>{children}</AdminGuard>
      </Suspense>
    </div>
  );
}
