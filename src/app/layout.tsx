import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Suspense } from "react";
import MobileNavLoader from "@/components/layout/MobileNavLoader";
import NotificationBellLoader from "@/components/layout/NotificationBellLoader";
import StoreShell from "@/components/layout/StoreShell";
import UserMenu from "@/components/layout/UserMenu";
import "./globals.css";

// Layout raiz: define fontes, metadados e envolve todas as páginas no StoreShell (cabeçalho, rodapé, navegação).
// Usado por todas as rotas do app.
// Fontes expostas como variáveis CSS (--font-inter / --font-playfair) usadas pelo Tailwind.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "Essência | Perfumes & Moda",
  description: "Perfumes e roupas para todos os momentos.",
};

// Tema fixo claro; viewportFit "cover" permite usar a área segura (notch) no mobile.
export const viewport: Viewport = {
  colorScheme: "light",
  viewportFit: "cover",
};

/**
 * Layout raiz. Recebe as páginas filhas e devolve o HTML base em pt-BR.
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${playfair.variable}`}>
      <body className="bg-cream text-ink antialiased">
        <StoreShell
          // Menu do usuário e navegação mobile dependem da sessão (dados dinâmicos),
          // por isso ficam em Suspense para não bloquear o restante da página.
          userMenu={
            <Suspense fallback={<span className="size-[26px]" />}>
              <UserMenu />
            </Suspense>
          }
          notificationBell={
            <Suspense fallback={null}>
              <NotificationBellLoader />
            </Suspense>
          }
          mobileNav={
            <Suspense fallback={null}>
              <MobileNavLoader />
            </Suspense>
          }
        >
          {children}
        </StoreShell>
      </body>
    </html>
  );
}