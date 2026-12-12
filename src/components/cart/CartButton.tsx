"use client";

import { ShoppingBag } from "lucide-react";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { useCart } from "@/store/cart";

export default function CartButton() {
  const open = useCart((s) => s.open);
  const count = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const hydrated = useHydrated();

  return (
    <button
      type="button"
      onClick={open}
      aria-label="Abrir carrinho"
      className="relative"
    >
      <ShoppingBag size={26} strokeWidth={1.5} />
      <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[11px] font-semibold">
        {hydrated ? count : 0}
      </span>
    </button>
  );
}