"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import AnnouncementBar from "./AnnouncementBar";
import CartDrawer from "../cart/CartDrawer";
import Footer from "./Footer";
import Header from "./Header";
import Nav from "./Nav";

// Mostra o visual da loja em todas as páginas, menos no painel admin
export default function StoreShell({
  userMenu,
  mobileNav,
  children,
}: {
  userMenu: ReactNode;
  mobileNav: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return <>{children}</>;

  return (
    <>
      <AnnouncementBar />
      <Header userMenu={userMenu} />

      {/* No celular a navegação fica na barra flutuante */}
      <div className="hidden md:block">
        <Suspense fallback={<div className="h-[46px] bg-blush" />}>
          <Nav />
        </Suspense>
      </div>

      <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <main>{children}</main>
        <Footer />
      </div>

      <CartDrawer />
      {mobileNav}
    </>
  );
}