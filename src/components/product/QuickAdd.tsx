"use client";

import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import type { FeaturedProduct } from "@/lib/queries/catalog";
import { useCart } from "@/store/cart";

const base =
  "mt-auto flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium transition sm:gap-2 sm:text-sm";

export default function QuickAdd({ product }: { product: FeaturedProduct }) {
  const addItem = useCart((s) => s.addItem);

  // Várias opções (volumes, tamanhos, cores): a pessoa precisa escolher
  if (product.variantCount > 1) {
    return (
      <Link
        href={`/produto/${product.slug}`}
        className={`${base} border border-ink bg-white text-ink hover:bg-ink hover:text-white`}
      >
        Escolher opções
      </Link>
    );
  }

  if (product.stock <= 0) {
    return (
      <button disabled className={`${base} cursor-not-allowed bg-ink/10 text-ink/40`}>
        Esgotado
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() =>
        addItem({
          variantId: product.variantId,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: product.image,
          label: product.variantLabel,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          stock: product.stock,
        })
      }
      className={`${base} bg-ink text-white hover:bg-rose`}
    >
      <ShoppingCart size={16} />
      <span className="sm:hidden">Adicionar</span>
      <span className="hidden sm:inline">Adicionar ao carrinho</span>
    </button>
  );
}