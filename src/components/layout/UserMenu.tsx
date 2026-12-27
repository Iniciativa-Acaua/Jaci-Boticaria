import {
  Bell,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  Ticket,
  User,
  UserCog,
} from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadNotificationCount } from "@/lib/queries/notifications";

const itemClass =
  "group/item flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition";
const linkClass = `${itemClass} text-ink/80 hover:bg-blush hover:text-ink`;
const iconClass = "text-ink/45 transition group-hover/item:text-rose";

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

export default async function UserMenu() {
  const user = await getCurrentUser();
  const unread = user ? await getUnreadNotificationCount(user.id) : 0;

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
        aria-label="Abrir menu da conta"
        className="flex cursor-pointer items-center gap-2.5 rounded-full p-1 pr-2 transition group-hover:bg-white/10 group-focus-within:bg-white/10"
      >
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt=""
            className="size-9 rounded-full object-cover ring-2 ring-white/20"
          />
        ) : (
          <span className="flex size-9 items-center justify-center rounded-full bg-rose/30 font-serif text-sm text-white ring-2 ring-white/15">
            {initials(user.name) || <User size={18} strokeWidth={1.6} />}
          </span>
        )}
        <span className="hidden max-w-24 truncate text-sm lg:inline">
          {user.name.split(" ")[0]}
        </span>
        <ChevronDown
          size={15}
          className="text-white/60 transition group-hover:rotate-180 group-focus-within:rotate-180"
        />
      </button>

      {/* Abre ao passar o mouse ou ao tocar/focar no botão */}
      <div className="invisible absolute right-0 top-full z-30 w-64 translate-y-1 pt-3 opacity-0 transition duration-150 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <div className="overflow-hidden rounded-2xl bg-white text-ink shadow-2xl shadow-ink/20 ring-1 ring-ink/10">
          <div className="flex items-center gap-3 border-b border-ink/10 bg-cream/60 px-4 py-3.5">
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt=""
                className="size-10 shrink-0 rounded-full object-cover ring-2 ring-white"
              />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush font-serif text-base text-ink ring-2 ring-white">
                {initials(user.name) || <User size={18} strokeWidth={1.6} />}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-ink/55">{user.email}</p>
            </div>
          </div>

          <div className="space-y-0.5 p-1.5">
            <Link href="/conta" className={linkClass}>
              <UserCog size={17} strokeWidth={1.6} className={iconClass} />
              Minha conta
            </Link>
            <Link href="/conta/pedidos" className={linkClass}>
              <Package size={17} strokeWidth={1.6} className={iconClass} />
              Meus pedidos
            </Link>
            <Link href="/conta/notificacoes" className={linkClass}>
              <Bell size={17} strokeWidth={1.6} className={iconClass} />
              Notificações
              {unread > 0 && (
                <span className="ml-auto rounded-full bg-rose/10 px-2 py-0.5 text-[11px] font-semibold text-rose">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <Link href="/conta/cupons" className={linkClass}>
              <Ticket size={17} strokeWidth={1.6} className={iconClass} />
              Meus cupons
            </Link>
            <Link href="/conta/enderecos" className={linkClass}>
              <MapPin size={17} strokeWidth={1.6} className={iconClass} />
              Endereços
            </Link>
            <Link href="/favoritos" className={linkClass}>
              <Heart size={17} strokeWidth={1.6} className={iconClass} />
              Favoritos
            </Link>
          </div>

          {user.role === "admin" && (
            <div className="border-t border-ink/10 p-1.5">
              <Link
                href="/admin"
                className={`${itemClass} bg-blush/60 font-medium text-ink hover:bg-ink hover:text-white`}
              >
                <ShieldCheck
                  size={17}
                  strokeWidth={1.7}
                  className="text-rose transition group-hover/item:text-white"
                />
                Painel admin
              </Link>
            </div>
          )}

          <form action={logoutAction} className="border-t border-ink/10 p-1.5">
            <button
              type="submit"
              className={`${itemClass} w-full text-left text-ink/80 hover:bg-rose/10 hover:text-rose`}
            >
              <LogOut size={17} strokeWidth={1.6} className={iconClass} />
              Sair
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
