"use client";

import { Gift, LogOut, Settings, Ticket, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/lib/auth/actions";

const items = [
  { href: "/conta", label: "Minha conta", Icon: User },
  { href: "/conta/cupons", label: "Meus cupons", Icon: Ticket },
  { href: "/conta/configuracoes", label: "Configurações", Icon: Settings },
];

export default function AccountNav() {
  const pathname = usePathname();

  return (
    <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
      <nav
        aria-label="Minha conta"
        className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-2 shadow-sm ring-1 ring-ink/10 lg:flex-col"
      >
        {items.map(({ href, label, Icon }) => {
          const active = href === "/conta" ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-sm transition ${
                active
                  ? "bg-ink text-white shadow"
                  : "text-ink/75 hover:bg-blush hover:text-ink"
              }`}
            >
              <Icon size={18} strokeWidth={1.6} />
              {label}
            </Link>
          );
        })}

        <form action={logoutAction} className="lg:mt-2 lg:border-t lg:border-ink/10 lg:pt-2">
          <button
            type="submit"
            className="flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-sm text-ink/75 transition hover:bg-blush hover:text-ink"
          >
            <LogOut size={18} strokeWidth={1.6} />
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