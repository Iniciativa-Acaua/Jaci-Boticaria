import { FlaskRound, Heart, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import CartButton from "../cart/CartButton";

export default function Header({
  userMenu,
  bell,
}: {
  userMenu: ReactNode;
  bell?: ReactNode;
}) {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:h-[72px] md:gap-6">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5 md:gap-3">
          <FlaskRound strokeWidth={1.2} className="size-8 text-rose md:size-10" />
          <div className="leading-tight">
            <span className="block font-serif text-2xl md:text-3xl">Essência</span>
            <span className="block text-[10px] text-white/70">
              Perfumes &amp; Moda
            </span>
          </div>
        </Link>

        {/* Busca (no celular, use o botão Buscar da barra de baixo) */}
        <form
          role="search"
          action="/catalogo"
          method="get"
          className="mx-auto hidden w-full max-w-xl items-center gap-3 rounded-full bg-cream px-5 py-3 text-ink md:flex"
        >
          <Search size={18} />
          <input
            type="search"
            name="q"
            placeholder="O que você procura?"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink/50"
          />
        </form>

        {/* Ícones */}
        <div className="ml-auto flex items-center gap-5">
          <div className="hidden md:block">{userMenu}</div>
          {bell}
          <Link href="/favoritos" aria-label="Favoritos">
            <Heart size={26} strokeWidth={1.5} />
          </Link>
          <div className="hidden md:block">
            <CartButton />
          </div>
        </div>
      </div>
    </header>
  );
}