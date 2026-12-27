"use client";

import {
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  PackageCheck,
  ReceiptText,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import TabBar, { type Tab } from "@/components/ui/TabBar";
import { logoutAction } from "@/lib/auth/actions";

const items = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/admin",
    active: (p: string) => p === "/admin",
  },
  {
    key: "pedidos",
    label: "Pedidos",
    href: "/admin/pedidos",
    active: (p: string) =>
      p.startsWith("/admin/pedidos") && !p.startsWith("/admin/pedidos/pagos"),
  },
  {
    key: "separar",
    label: "A separar",
    href: "/admin/pedidos/pagos",
    active: (p: string) => p.startsWith("/admin/pedidos/pagos"),
  },
  {
    key: "produtos",
    label: "Produtos",
    href: "/admin/produtos",
    active: (p: string) => p.startsWith("/admin/produtos"),
  },
  {
    key: "cupons",
    label: "Cupons",
    href: "/admin/cupons",
    active: (p: string) => p.startsWith("/admin/cupons"),
  },
  {
    key: "usuarios",
    label: "Usuários",
    href: "/admin/usuarios",
    active: (p: string) => p.startsWith("/admin/usuarios"),
  },
  {
    key: "mensagens",
    label: "Mensagens",
    href: "/admin/mensagens",
    active: (p: string) => p.startsWith("/admin/mensagens"),
  },
  {
    key: "newsletter",
    label: "Newsletter",
    href: "/admin/newsletter",
    active: (p: string) => p.startsWith("/admin/newsletter"),
    wideOnly: true,
  },
];

// No celular a barra flutuante mostra só o essencial (dashboard, pedidos, a
// separar, produtos e mensagens); cupons, usuários e newsletter ficam no
// acesso rápido do dashboard.
const tabIcons: Record<string, typeof Package> = {
  dashboard: LayoutDashboard,
  pedidos: ReceiptText,
  separar: PackageCheck,
  produtos: Package,
  mensagens: Mail,
};

// Navegação do painel admin: links no cabeçalho (desktop) e barra flutuante (celular).
// No celular a barra mostra as seções principais; Newsletter fica acessível pelo Dashboard.
export default function AdminNav({
  userName,
  unread,
}: {
  userName: string;
  unread: number;
}) {
  const pathname = usePathname();
  const initial = userName.trim().charAt(0).toUpperCase() || "A";

  const desktopItems = items.map((item) => ({
    ...item,
    active: item.active(pathname),
  }));

  const tabs: Tab[] = desktopItems
    .filter((item) => tabIcons[item.key])
    .map(({ key, label, href, active }) => {
      const Icon = tabIcons[key];
      return {
        key,
        label,
        href,
        active,
        dot: key === "mensagens" && unread > 0,
        icon: () => <Icon size={22} strokeWidth={1.7} />,
      };
    });

  return (
    <>
      {/* Computador: links no cabeçalho */}
      <nav
        aria-label="Painel administrativo"
        className="ml-4 hidden items-center gap-1 text-sm lg:flex"
      >
        {desktopItems.map(({ key, label, href, active, wideOnly }) => (
          <Link
            key={key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${wideOnly ? "hidden xl:flex" : "flex"} items-center gap-1.5 rounded-full px-3 py-1.5 whitespace-nowrap transition ${
              active
                ? "bg-white font-medium text-ink shadow-sm"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            {label}
            {key === "mensagens" && unread > 0 && (
              <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose px-1 text-[10px] leading-none font-semibold text-white">
                {unread}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1 text-sm">
        <span className="flex items-center gap-2 pr-1 xl:pr-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 font-serif text-sm text-white ring-1 ring-white/15">
            {initial}
          </span>
          <span className="hidden max-w-28 truncate text-white/70 xl:inline">
            {userName}
          </span>
        </span>

        {/* Logout via server action */}
        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Sair"
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut size={16} />
            <span className="hidden lg:inline">Sair</span>
          </button>
        </form>
      </div>

      {/* Celular: barra flutuante */}
      <TabBar label="Painel" className="lg:hidden" tabs={tabs} />
    </>
  );
}
