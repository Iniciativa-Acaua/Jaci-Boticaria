"use client";

import { ShoppingCart } from "lucide-react";
import ProductImage from "@/components/product/ProductImage";
import type { ProductType } from "@/lib/domain/product-options";
import { formatPrice } from "@/lib/utils/format";

// Prévia de como o produto aparece no cartão do catálogo, atualizada enquanto
// a pessoa preenche o formulário de cadastro (espelha o ProductCard da loja).
export type PreviewDraft = {
  type: ProductType;
  name: string;
  badge: string;
  image: string | null;
  price: number | null; // centavos; null enquanto o preço não foi digitado
  compareAtPrice: number | null;
  variantCount: number;
};

export default function ProductPreview({ draft }: { draft: PreviewDraft }) {
  const name = draft.name.trim();
  const badge = draft.badge.trim();
  const off =
    draft.price !== null &&
    draft.compareAtPrice !== null &&
    draft.compareAtPrice > draft.price
      ? Math.round((1 - draft.price / draft.compareAtPrice) * 100)
      : 0;
  const multiple = draft.variantCount > 1;

  return (
    <article className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
      <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-b from-blush to-white">
        <ProductImage
          src={draft.image}
          alt={name || "Prévia do produto"}
          type={draft.type}
          className="size-full object-cover"
        />

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {badge && (
            <span className="rounded-full bg-rose px-3 py-1 text-xs font-medium text-white shadow-sm">
              {badge}
            </span>
          )}
          {off > 0 && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              {off}% OFF
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 p-3 sm:p-4">
        <p
          className={`line-clamp-2 min-h-[2.5rem] text-sm font-medium ${
            name ? "" : "italic text-ink/35"
          }`}
        >
          {name || "Nome do produto"}
        </p>

        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {multiple && <span className="text-xs text-ink/55">a partir de</span>}
          <span
            className={`text-lg font-bold ${
              draft.price !== null ? "" : "text-ink/35"
            }`}
          >
            {draft.price !== null ? formatPrice(draft.price) : "R$ —"}
          </span>
          {off > 0 && draft.compareAtPrice !== null && (
            <span className="text-xs text-ink/45 line-through">
              {formatPrice(draft.compareAtPrice)}
            </span>
          )}
        </div>

        {/* Só ilustrativo: reproduz o botão do cartão real (QuickAdd) */}
        <span
          aria-hidden="true"
          className={`mt-auto flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-medium sm:gap-2 sm:text-sm ${
            multiple
              ? "border border-ink bg-white text-ink"
              : "bg-ink text-white"
          }`}
        >
          {multiple ? (
            "Escolher opções"
          ) : (
            <>
              <ShoppingCart size={16} />
              <span className="sm:hidden">Adicionar</span>
              <span className="hidden sm:inline">Adicionar ao carrinho</span>
            </>
          )}
        </span>
      </div>
    </article>
  );
}
