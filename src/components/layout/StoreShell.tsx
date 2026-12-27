"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import AnnouncementBar from "./AnnouncementBar";
import CartDrawer from "../cart/CartDrawer";
import Footer from "./Footer";
import Header from "./Header";
import Nav from "./Nav";

// Renderiza o conteúdo só fora do painel admin (/admin tem o próprio visual).
// Lê o pathname, que em rotas com parâmetro (ex.: /produto/[slug]) só existe
// em tempo de requisição; por isso SEMPRE deve ficar dentro de <Suspense>.
function StoreOnly({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return <>{children}</>;
}

// Casca da loja: aviso, cabeçalho, navegação, rodapé, carrinho e barra mobile.
// O conteúdo da página (children) é renderizado uma única vez, fora dos
// Suspense, para não bloquear nem duplicar a página.
export default function StoreShell({
  userMenu,
  notificationBell,
  mobileNav,
  children,
}: {
  userMenu: ReactNode;
  notificationBell?: ReactNode;
  mobileNav: ReactNode;
  children: ReactNode;
}) {
  // Topo da loja (também usado como fallback enquanto o pathname não é conhecido)
  const top = (
    <>
      <AnnouncementBar />
      <Header userMenu={userMenu} bell={notificationBell} />

      {/* No celular a navegação fica na barra flutuante */}
      <div className="hidden md:block">
        <Suspense fallback={<div className="h-[46px] bg-blush" />}>
          <Nav />
        </Suspense>
      </div>
    </>
  );

  // Rodapé com espaço extra no mobile para a barra flutuante não cobrir o conteúdo
  const bottom = (
    <div className="pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <Footer />
    </div>
  );

  return (
    <>
      <Suspense fallback={top}>
        <StoreOnly>{top}</StoreOnly>
      </Suspense>

      <main>{children}</main>

      <Suspense fallback={bottom}>
        <StoreOnly>{bottom}</StoreOnly>
      </Suspense>

      <Suspense fallback={null}>
        <StoreOnly>
          <CartDrawer />
          {mobileNav}
        </StoreOnly>
      </Suspense>
    </>
  );
}
