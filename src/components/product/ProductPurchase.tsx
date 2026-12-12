"use client";

import { Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { formatPrice, variantLabel } from "@/lib/utils/format";
import { useCart } from "@/store/cart";

type Variant = {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  volumeMl: number | null;
  size: string | null;
  color: string | null;
};

const unique = <T,>(list: (T | null)[]) =>
  [...new Set(list.filter((x): x is T => x !== null))];

const optionClass = (active: boolean, disabled: boolean) =>
  `rounded-full border px-4 py-2 text-sm transition ${
    active
      ? "border-ink bg-ink text-white"
      : disabled
        ? "cursor-not-allowed border-ink/10 text-ink/30 line-through"
        : "border-ink/20 hover:border-rose hover:text-rose"
  }`;

export default function ProductPurchase({
  product,
  kind,
  variants,
}: {
  product: { id: string; slug: string; name: string; image: string | null };
  kind: "perfume" | "roupa";
  variants: Variant[];
}) {
  const addItem = useCart((s) => s.addItem);

  const first = variants.find((v) => v.stock > 0) ?? variants[0];
  const [volume, setVolume] = useState(first.volumeMl);
  const [size, setSize] = useState(first.size);
  const [color, setColor] = useState(first.color);
  const [qty, setQty] = useState(1);

  const selected =
    kind === "perfume"
      ? variants.find((v) => v.volumeMl === volume)
      : variants.find((v) => v.size === size && v.color === color);

  const hasStock = (pred: (v: Variant) => boolean) =>
    variants.some((v) => pred(v) && v.stock > 0);

  // Ao trocar o tamanho, mantém a cor se existir; senão vai para uma cor disponível
  function pickSize(s: string) {
    const match =
      variants.find((v) => v.size === s && v.color === color && v.stock > 0) ??
      variants.find((v) => v.size === s && v.stock > 0) ??
      variants.find((v) => v.size === s);
    setSize(s);
    if (match) setColor(match.color);
    setQty(1);
  }

  function pickColor(c: string) {
    const match =
      variants.find((v) => v.color === c && v.size === size && v.stock > 0) ??
      variants.find((v) => v.color === c && v.stock > 0) ??
      variants.find((v) => v.color === c);
    setColor(c);
    if (match) setSize(match.size);
    setQty(1);
  }

  const max = selected?.stock ?? 0;
  const q = Math.min(qty, Math.max(max, 1));
  const off =
    selected?.compareAtPrice && selected.compareAtPrice > selected.price
      ? Math.round((1 - selected.price / selected.compareAtPrice) * 100)
      : 0;

  function handleAdd() {
    if (!selected || selected.stock <= 0) return;
    addItem(
      {
        variantId: selected.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        label: variantLabel(selected),
        price: selected.price,
        compareAtPrice: selected.compareAtPrice,
        stock: selected.stock,
      },
      q,
    );
  }

  return (
    <div className="space-y-6">
      {/* Preço */}
      {selected && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-3xl font-bold">{formatPrice(selected.price)}</span>
          {off > 0 && (
            <>
              <span className="text-ink/45 line-through">
                {formatPrice(selected.compareAtPrice!)}
              </span>
              <span className="rounded-full bg-rose/15 px-2.5 py-1 text-sm font-semibold text-rose">
                {off}% OFF
              </span>
            </>
          )}
        </div>
      )}

      {/* Opções */}
      {kind === "perfume" ? (
        <div>
          <p className="mb-2 text-sm font-medium">Volume</p>
          <div className="flex flex-wrap gap-2">
            {unique(variants.map((v) => v.volumeMl)).map((ml) => {
              const disabled = !hasStock((v) => v.volumeMl === ml);
              return (
                <button
                  key={ml}
                  type="button"
                  onClick={() => {
                    setVolume(ml);
                    setQty(1);
                  }}
                  className={optionClass(ml === volume, disabled)}
                >
                  {ml}ml
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div>
            <p className="mb-2 text-sm font-medium">
              Cor: <span className="font-normal text-ink/70">{color}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {unique(variants.map((v) => v.color)).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => pickColor(c)}
                  className={optionClass(
                    c === color,
                    !hasStock((v) => v.color === c),
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Tamanho</p>
            <div className="flex flex-wrap gap-2">
              {unique(variants.map((v) => v.size)).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => pickSize(s)}
                  className={optionClass(
                    s === size,
                    !hasStock((v) => v.size === s),
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Quantidade e botão */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center rounded-full border border-ink/20">
          <button
            type="button"
            onClick={() => setQty(Math.max(1, q - 1))}
            disabled={q <= 1}
            aria-label="Diminuir quantidade"
            className="flex size-11 items-center justify-center disabled:opacity-30"
          >
            <Minus size={16} />
          </button>
          <span className="w-8 text-center font-medium">{q}</span>
          <button
            type="button"
            onClick={() => setQty(Math.min(max, q + 1))}
            disabled={q >= max}
            aria-label="Aumentar quantidade"
            className="flex size-11 items-center justify-center disabled:opacity-30"
          >
            <Plus size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!selected || selected.stock <= 0}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-8 py-3.5 font-medium text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:bg-ink/20"
        >
          <ShoppingCart size={18} />
          {selected && selected.stock > 0 ? "Adicionar ao carrinho" : "Indisponível"}
        </button>
      </div>

      {selected && selected.stock > 0 && selected.stock <= 5 && (
        <p className="text-sm text-rose">
          Restam apenas {selected.stock}{" "}
          {selected.stock === 1 ? "unidade" : "unidades"}.
        </p>
      )}
    </div>
  );
}