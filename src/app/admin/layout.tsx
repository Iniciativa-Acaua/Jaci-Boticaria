import { ExternalLink, FlaskRound, LogOut, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logoutAction } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) redirect("/entrar?next=/admin/produtos/novo");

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

  return (
    <>
      <header className="sticky top-0 z-20 bg-ink text-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <FlaskRound size={24} strokeWidth={1.3} className="text-rose" />
          <span className="font-serif text-xl">Essência</span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-white/70">
            Painel
          </span>

          <div className="ml-auto flex items-center gap-5 text-sm">
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1.5 text-white/70 transition hover:text-white"
            >
              Ver loja <ExternalLink size={14} />
            </Link>
            <Link
              href="/admin/cupons"
              className="rounded-full px-3 py-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              Cupons
            </Link>
            <Link
              href="/admin/usuarios"
              className="rounded-full px-3 py-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              Usuários
            </Link>
            <Link
              href="/admin/mensagens"
              className="rounded-full px-3 py-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
            >
              Mensagens
            </Link>

            <span className="hidden text-white/50 sm:inline">{user.name}</span>

            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-1.5 text-white/70 transition hover:text-white"
              >
                Sair <LogOut size={14} />
              </button>
            </form>
          </div>
        </div>
      </header>

      {children}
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
      <Suspense fallback={<div className="h-14 bg-ink" />}>
        <AdminGuard>{children}</AdminGuard>
      </Suspense>
      
    </div>
  );
}