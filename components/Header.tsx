import { FlaskRound, Heart, Search } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import CartButton from "./CartButton";

export default function Header({ userMenu }: { userMenu: ReactNode }) {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-4">
        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <FlaskRound size={40} strokeWidth={1.2} className="text-rose" />
          <div className="leading-tight">
            <span className="block font-serif text-3xl">Jacileide</span>
            <span className="block text-[10px] text-white/70">
              Perfumes &amp; Moda
            </span>
          </div>
        </Link>

        {/* Busca */}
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
          {userMenu}
          <Link href="/favoritos" aria-label="Favoritos">
            <Heart size={26} strokeWidth={1.5} />
          </Link>
          <CartButton />
        </div>
      </div>
    </header>
  );
}