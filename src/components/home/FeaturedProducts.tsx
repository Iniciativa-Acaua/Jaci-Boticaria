import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import ProductCard from "@/components/product/ProductCard";
import { getFavoriteIds } from "@/lib/queries/favorite";
import { getFeaturedProducts } from "@/lib/queries/catalog";

// Destaques vêm do banco: consulta a cada requisição, não durante o build.
export default async function FeaturedProducts() {
  await connection();
  const [items, favIds] = await Promise.all([
    getFeaturedProducts(8),
    getFavoriteIds(),
  ]);

  return (
    <section>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="border-l-4 border-rose pl-3 font-serif text-3xl">
          Destaques da Semana
        </h2>
        <Link
          href="/catalogo?destaques=1"
          className="flex items-center gap-1.5 text-sm text-rose hover:underline"
        >
          Ver todos <ArrowRight size={16} />
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/15 px-5 py-12 text-center text-sm text-ink/50">
          Nenhum destaque ainda. No painel, marque &ldquo;Mostrar em Destaques
          da Semana&rdquo; ao cadastrar um produto.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} liked={favIds.includes(p.id)} />
          ))}
        </div>
      )}
    </section>
  );
}