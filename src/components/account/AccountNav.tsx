"use client";

import { Bell, Gift, LogOut, MapPin, Package, Settings, Ticket, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/auth/actions";

const items = [
  { href: "/conta", label: "Minha conta", Icon: User },
  { href: "/conta/pedidos", label: "Meus pedidos", Icon: Package },
  { href: "/conta/notificacoes", label: "Notificações", Icon: Bell },
  { href: "/conta/enderecos", label: "Endereços", Icon: MapPin },
  { href: "/conta/cupons", label: "Meus cupons", Icon: Ticket },
  { href: "/conta/configuracoes", label: "Configurações", Icon: Settings },
];

const itemClass =
  "flex flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-2.5 text-center text-[11px] leading-tight font-medium whitespace-nowrap transition sm:text-xs lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3 lg:text-sm lg:font-normal";

export default function AccountNav({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();

  return (
    <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:self-start">
      <nav
        aria-label="Minha conta"
        className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-ink/10 lg:flex lg:flex-col"
      >
        {items.map(({ href, label, Icon }) => {
          const active = href === "/conta" ? pathname === href : pathname.startsWith(href);
          const notifHref = href === "/conta/notificacoes";
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${itemClass} ${
                active
                  ? "bg-ink text-white shadow"
                  : "text-ink/75 hover:bg-blush hover:text-ink"
              }`}
            >
              <Icon size={19} strokeWidth={1.6} className="shrink-0" />
              {label}
              {notifHref && unread > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                    active ? "bg-white text-ink" : "bg-rose text-white"
                  }`}
                >
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
          );
        })}

        <form
          action={logoutAction}
          className="col-span-3 lg:mt-2 lg:border-t lg:border-ink/10 lg:pt-2"
        >
          <button
            type="submit"
            className={`${itemClass} w-full text-ink/75 hover:bg-blush hover:text-ink`}
          >
            <LogOut size={19} strokeWidth={1.6} className="shrink-0" />
            Sair
          </button>
        </form>
      </nav>

      <div className="hidden rounded-2xl bg-gradient-to-br from-ink via-ink to-[#3a1522] p-5 text-center text-white lg:block">
        <Gift size={30} strokeWidth={1.3} className="mx-auto text-rose" />
        <p className="mt-2 font-serif text-lg leading-snug">Resgate cupons incríveis!</p>
        <Link
          href="/conta/cupons"
          className="mt-3 inline-block rounded-full bg-rose px-5 py-2 text-xs font-medium transition hover:bg-white hover:text-ink"
        >
          Ver cupons
        </Link>
      </div>
    </aside>
  );
}