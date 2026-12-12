import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Suspense } from "react";
import MobileNavLoader from "@/components/layout/MobileNavLoader";
import StoreShell from "@/components/layout/StoreShell";
import UserMenu from "@/components/layout/UserMenu";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "Essência | Perfumes & Moda",
  description: "Perfumes e roupas para todos os momentos.",
};

export const viewport: Viewport = {
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${playfair.variable}`}>
      <body className="bg-cream text-ink antialiased">
        <StoreShell
          userMenu={
            <Suspense fallback={<span className="size-[26px]" />}>
              <UserMenu />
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