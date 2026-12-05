import { Heart, Star } from "lucide-react";
import Link from "next/link";
import { formatCount, formatPrice } from "@/lib/format";
import type { FeaturedProduct } from "@/lib/queries";
import ProductImage from "./ProductImage";
import QuickAdd from "./QuickAdd";

export default function ProductCard({ product }: { product: FeaturedProduct }) {
  const { compareAtPrice, price } = product;
  const off =
    compareAtPrice && compareAtPrice > price
      ? Math.round((1 - price / compareAtPrice) * 100)
      : 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-rose/10">
      <div className="relative aspect-square overflow-hidden bg-gradient-to-b from-blush to-white">
        <Link
          href={`/produto/${product.slug}`}
          aria-label={product.name}
          className="block size-full"
        >
          <ProductImage
            src={product.image}
            alt={product.name}
            type={product.type}
            className="size-full object-contain p-4 transition duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.badge && (
            <span className="rounded-full bg-rose px-3 py-1 text-xs font-medium text-white shadow-sm">
              {product.badge}
            </span>
          )}
          {off > 0 && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              {off}% OFF
            </span>
          )}
        </div>

        <button
          type="button"
          aria-label="Favoritar"
          className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/80 text-ink/70 backdrop-blur transition hover:bg-white hover:text-rose"
        >
          <Heart size={18} strokeWidth={1.6} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <Link
          href={`/produto/${product.slug}`}
          className="line-clamp-2 min-h-[2.5rem] text-sm font-medium transition hover:text-rose"
        >
          {product.name}
        </Link>

        {product.rating !== null && (
          <p className="flex items-center gap-1 text-xs text-ink/60">
            <span className="flex text-amber-500">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={13}
                  fill={n <= Math.round(product.rating!) ? "currentColor" : "none"}
                />
              ))}
            </span>
            <span className="font-medium text-ink">
              {product.rating.toFixed(1).replace(".", ",")}
            </span>
            ({formatCount(product.reviewCount)})
          </p>
        )}

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {product.variantCount > 1 && (
            <span className="text-xs text-ink/55">a partir de</span>
          )}
          <span className="text-lg font-bold">{formatPrice(price)}</span>
          {off > 0 && (
            <span className="text-xs text-ink/45 line-through">
              {formatPrice(compareAtPrice!)}
            </span>
          )}
        </div>

        <QuickAdd product={product} />
      </div>
    </article>
  );
}