import { LogOut, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

export default async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Link
        href="/entrar"
        aria-label="Entrar"
        className="flex items-center gap-2 transition hover:text-rose"
      >
        <User size={26} strokeWidth={1.5} />
        <span className="hidden text-sm lg:inline">Entrar</span>
      </Link>
    );
  }

  return (
    <div className="group relative">
      <button
        type="button"
        aria-label="Minha conta"
        className="flex items-center gap-2 transition hover:text-rose"
      >
        <User size={26} strokeWidth={1.5} />
        <span className="hidden max-w-24 truncate text-sm lg:inline">
          {user.name.split(" ")[0]}
        </span>
      </button>

      {/* Abre ao passar o mouse ou ao tocar/focar no botão */}
      <div className="invisible absolute right-0 top-full z-30 w-60 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <div className="overflow-hidden rounded-2xl bg-white text-ink shadow-xl ring-1 ring-ink/10">
          <div className="border-b border-ink/10 px-4 py-3">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-ink/55">{user.email}</p>
          </div>

          {user.role === "admin" && (
            <Link
              href="/admin/produtos/novo"
              className="flex items-center gap-2.5 px-4 py-3 text-sm transition hover:bg-blush"
            >
              <ShieldCheck size={16} className="text-rose" /> Painel admin
            </Link>
          )}

          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm transition hover:bg-blush"
            >
              <LogOut size={16} className="text-ink/60" /> Sair
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}