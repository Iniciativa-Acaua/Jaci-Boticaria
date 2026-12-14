"use client";

import {
  ExternalLink,
  LogOut,
  Mail,
  Package,
  Plus,
  Ticket,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import TabBar, { type Tab } from "@/components/ui/TabBar";
import { logoutAction } from "@/lib/auth/actions";

// Navegação do painel admin: links no cabeçalho (desktop) e barra flutuante (celular).
// Usado no layout de /admin.

/**
 * Props: `userName` é o nome do admin logado; `unread` é a quantidade de
 * mensagens não lidas (mostra contador no desktop e ponto na barra do celular).
 */
export default function AdminNav({
  userName,
  unread,
}: {
  userName: string;
  unread: number;
}) {
  const pathname = usePathname();

  // Itens do menu; "active" é calculado pela rota atual
  const items = [
    {
      // "Produtos" não fica ativo em /novo, que tem item próprio
      key: "produtos",
      label: "Produtos",
      href: "/admin/produtos",
      Icon: Package,
      active: pathname.startsWith("/admin/produtos") && pathname !== "/admin/produtos/novo",
    },
    {
      key: "cupons",
      label: "Cupons",
      href: "/admin/cupons",
      Icon: Ticket,
      active: pathname.startsWith("/admin/cupons"),
    },
    {
      key: "novo",
      label: "Novo produto",
      href: "/admin/produtos/novo",
      Icon: Plus,
      active: pathname === "/admin/produtos/novo",
    },
    {
      key: "usuarios",
      label: "Usuários",
      href: "/admin/usuarios",
      Icon: Users,
      active: pathname.startsWith("/admin/usuarios"),
    },
    {
      key: "mensagens",
      label: "Mensagens",
      href: "/admin/mensagens",
      Icon: Mail,
      active: pathname.startsWith("/admin/mensagens"),
    },
  ];

  // Mesmos itens no formato da TabBar do celular; "dot" sinaliza mensagens não lidas
  const tabs: Tab[] = items.map(({ key, label, href, Icon, active }) => ({
    key,
    label,
    href,
    active,
    dot: key === "mensagens" && unread > 0,
    icon: () => <Icon size={26} strokeWidth={1.8} />,
  }));

  return (
    <>
      {/* Computador: links no cabeçalho */}
      <nav className="ml-4 hidden items-center gap-1 text-sm lg:flex">
        {items.map(({ key, label, href, active }) => (
          <Link
            key={key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition ${
              active
                ? "bg-white/15 text-white"
                : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            {label}
            {key === "mensagens" && unread > 0 && (
              <span className="flex min-w-5 items-center justify-center rounded-full bg-rose px-1.5 text-[11px] font-semibold text-white">
                {unread}
              </span>
            )}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1 text-sm">
        <Link
          href="/"
          target="_blank"
          aria-label="Ver loja"
          className="flex items-center gap-1.5 rounded-full px-3 py-2 text-white/70 transition hover:text-white"
        >
          <ExternalLink size={16} />
          <span className="hidden lg:inline">Ver loja</span>
        </Link>

        <span className="hidden px-2 text-white/50 xl:inline">{userName}</span>

        {/* Logout via server action */}
        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Sair"
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-white/70 transition hover:text-white"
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