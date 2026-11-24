import { Suspense } from "react";
import Categories from "@/components/home/Categories";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import Hero from "@/components/home/Hero";
import PromoBanners from "@/components/home/PromoBanners";

function HeroSkeleton() {
  return (
    <div className="h-[340px] animate-pulse rounded-3xl bg-blush md:h-[480px]" />
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-[380px] animate-pulse rounded-2xl bg-blush" />
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6">
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <Categories />

      <Suspense fallback={<GridSkeleton />}>
        <FeaturedProducts />
      </Suspense>

      <PromoBanners />
    </div>
  );
}