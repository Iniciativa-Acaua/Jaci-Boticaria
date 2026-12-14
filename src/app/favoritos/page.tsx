import { Heart } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/product/ProductCard";
import { requireUser } from "@/lib/auth/guard";
import { getFavoriteProducts } from "@/lib/queries/favorite";

// Página de favoritos (/favoritos): lista os produtos curtidos pelo usuário logado.
export const metadata = { title: "Favoritos" };

// Conteúdo dinâmico (sessão + banco), renderizado sob Suspense.
async function Favorites() {
  // Exige login; sem sessão redireciona para /entrar e volta para /favoritos.
  const user = await requireUser("/favoritos");
  // Consulta os produtos favoritados pelo usuário.
  const items = await getFavoriteProducts(user.id);

  // Estado vazio com convite para explorar o catálogo.
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
        <Heart size={48} strokeWidth={1} className="text-rose" />
        <p className="mt-4 font-serif text-2xl">Nenhum favorito ainda</p>
        <p className="mt-1 max-w-sm text-sm text-ink/60">
          Toque no coração dos produtos que você gostar para guardá-los aqui.
        </p>
        <Link
          href="/catalogo"
          className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
        >
          Ver catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => (
        // Todos aqui já são favoritos, então o coração começa marcado.
        <ProductCard key={p.id} product={p} liked />
      ))}
    </div>
  );
}

// Casca estática com título; a lista é carregada em Suspense.
export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-5 font-serif text-3xl sm:text-4xl">Meus favoritos</h1>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-blush" />}>
        <Favorites />
      </Suspense>
    </div>
  );
}
