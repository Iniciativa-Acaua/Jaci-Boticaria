"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { formatPrice } from "@/lib/utils/format";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useCart } from "@/store/cart";

export default function CartDrawer() {
  const hydrated = useHydrated();
  const storeItems = useCart((s) => s.items);
  const isOpen = useCart((s) => s.isOpen);
  const { close, setQuantity, removeItem } = useCart.getState();

  const items = hydrated ? storeItems : [];
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  // Esc fecha e a página de trás não rola enquanto a gaveta está aberta
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, close]);

  return (
    <>
      <div
        onClick={close}
        aria-hidden
        className={`fixed inset-0 z-40 bg-ink/50 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-label="Carrinho de compras"
        inert={!isOpen}
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="font-serif text-2xl">Seu carrinho</h2>
          <button onClick={close} aria-label="Fechar carrinho">
            <X size={22} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingBag size={48} strokeWidth={1} className="text-rose" />
            <p className="font-medium">Seu carrinho está vazio</p>
            <button
              onClick={close}
              className="rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
            >
              Continuar comprando
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {items.map((item) => (
                <li
                  key={item.variantId}
                  className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm"
                >
                  <Link
                    href={`/produto/${item.slug}`}
                    onClick={close}
                    className="size-24 shrink-0 overflow-hidden rounded-xl bg-blush"
                  >
                    {item.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        className="size-full object-cover"
                      />
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/produto/${item.slug}`}
                      onClick={close}
                      className="line-clamp-2 text-sm font-medium hover:text-rose"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-ink/60">{item.label}</p>

                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-ink/15">
                        <button
                          onClick={() =>
                            setQuantity(item.variantId, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          aria-label="Diminuir quantidade"
                          className="flex size-8 items-center justify-center disabled:opacity-30"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-6 text-center text-sm">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            setQuantity(item.variantId, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stock}
                          aria-label="Aumentar quantidade"
                          className="flex size-8 items-center justify-center disabled:opacity-30"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <span className="text-sm font-bold">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => removeItem(item.variantId)}
                    aria-label={`Remover ${item.name}`}
                    className="self-start text-ink/40 transition hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>

            <footer className="space-y-3 border-t border-ink/10 bg-white px-5 py-5">
              <div className="flex items-center justify-between">
                <span className="text-ink/70">Subtotal</span>
                <span className="text-xl font-bold">{formatPrice(subtotal)}</span>
              </div>
              <p className="text-xs text-ink/55">
                Frete e descontos são calculados no checkout.
              </p>
              <Link
                href="/checkout"
                onClick={close}
                className="block rounded-full bg-ink py-3 text-center text-sm font-medium text-white transition hover:bg-rose"
              >
                Finalizar compra
              </Link>
              <button
                onClick={close}
                className="block w-full text-center text-sm text-ink/70 hover:text-rose"
              >
                Continuar comprando
              </button>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}