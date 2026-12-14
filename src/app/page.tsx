import { Suspense } from "react";
import Categories from "@/components/home/Categories";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import Hero from "@/components/home/Hero";
import PromoBanners from "@/components/home/PromoBanners";

// Página inicial (/): monta a home com hero, categorias, destaques e banners.
// Seções que consultam o banco ficam em Suspense, com skeletons enquanto carregam.

// Placeholder com a mesma altura do Hero para evitar salto de layout.
function HeroSkeleton() {
  return (
    <div className="h-[340px] animate-pulse rounded-3xl bg-blush md:h-[480px]" />
  );
}

// Placeholder da grade de produtos em destaque (4 cartões).
function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-[380px] animate-pulse rounded-2xl bg-blush" />
      ))}
    </div>
  );
}

/**
 * Home da loja. Não recebe props e devolve a composição das seções.
 */
export default function Home() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6">
      {/* Hero busca dados dinâmicos: Suspense com skeleton. */}
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <Categories />

      {/* Produtos em destaque vêm do banco: Suspense com skeleton. */}
      <Suspense fallback={<GridSkeleton />}>
        <FeaturedProducts />
      </Suspense>

      <PromoBanners />
    </div>
  );
}