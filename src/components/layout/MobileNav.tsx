"use client";

import {
  Home,
  LayoutDashboard,
  LayoutGrid,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import { usePathname } from "next/navigation";
import Avatar from "@/components/ui/Avatar";
import TabBar, { type Tab } from "@/components/ui/TabBar";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useCart } from "@/store/cart";

export type MobileUser = {
  name: string;
  avatarUrl: string | null;
  role: "customer" | "admin";
} | null;

export default function MobileNav({ user }: { user: MobileUser }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const openCart = useCart((s) => s.open);
  const cartOpen = useCart((s) => s.isOpen);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));

  const onAccount =
    pathname.startsWith("/conta") ||
    pathname === "/entrar" ||
    pathname === "/cadastrar";

  // Atalho para o painel: só aparece para administradores
  const adminTabs: Tab[] =
    user?.role === "admin"
      ? [
          {
            key: "admin",
            label: "Painel administrativo",
            href: "/admin",
            active: pathname.startsWith("/admin"),
            icon: (a) => (
              <LayoutDashboard
                size={26}
                strokeWidth={1.8}
                fill={a ? "currentColor" : "none"}
              />
            ),
          },
        ]
      : [];

  const tabs: Tab[] = [
    {
      key: "home",
      label: "Início",
      href: "/",
      active: pathname === "/",
      icon: (a) => (
        <Home size={26} strokeWidth={1.8} fill={a ? "currentColor" : "none"} />
      ),
    },
    {
      key: "catalog",
      label: "Catálogo",
      href: "/catalogo",
      active: pathname.startsWith("/catalogo"),
      icon: (a) => (
        <LayoutGrid size={26} strokeWidth={1.8} fill={a ? "currentColor" : "none"} />
      ),
    },
    {
      key: "cart",
      label: "Carrinho",
      onClick: openCart,
      active: cartOpen,
      dot: hydrated && count > 0,
      icon: (a) => (
        <ShoppingBag size={26} strokeWidth={1.8} fill={a ? "currentColor" : "none"} />
      ),
    },
    {
      key: "search",
      label: "Buscar",
      href: "/catalogo?buscar=1",
      active: false,
      icon: () => <Search size={26} strokeWidth={1.8} />,
    },
    ...adminTabs,
    {
      key: "account",
      label: user ? "Minha conta" : "Entrar",
      href: user ? "/conta" : "/entrar",
      active: onAccount,
      icon: (a) =>
        user ? (
          <Avatar
            name={user.name}
            src={user.avatarUrl}
            size={28}
            className={a ? "ring-2 ring-white" : ""}
          />
        ) : (
          <User size={26} strokeWidth={1.8} />
        ),
    },
  ];

  return <TabBar label="Navegação principal" className="md:hidden" tabs={tabs} />;
}