"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import AnnouncementBar from "./AnnouncementBar";
import CartDrawer from "./CartDrawer";
import Footer from "./Footer";
import Header from "./Header";
import Nav from "./Nav";

// Mostra o visual da loja em todas as páginas, menos no painel admin
export default function StoreShell({
  userMenu,
  children,
}: {
  userMenu: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) return <>{children}</>;

  return (
    <>
      <AnnouncementBar />
      <Header userMenu={userMenu} />
      <Suspense fallback={<div className="h-[46px] bg-blush" />}>
        <Nav />
      </Suspense>
      <main>{children}</main>
      <Footer />
      <CartDrawer />
    </>
  );
}