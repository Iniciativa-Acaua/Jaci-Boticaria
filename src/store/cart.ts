import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

// Carrinho do cliente (Zustand), persistido em localStorage na chave
// "essencia-cart". Cada item representa uma variação de produto.
/** Item do carrinho: cópia dos dados da variação no momento em que foi adicionada. */
export type CartItem = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  label: string; // "100ml" ou "M · Preto"
  price: number; // centavos
  compareAtPrice: number | null;
  stock: number;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  // Controla a gaveta do carrinho (não persistido)
  isOpen: boolean;
  // Soma à quantidade existente (ou cria o item), limitada ao estoque; abre a gaveta
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  // Define a quantidade, mantida entre 1 e o estoque do item
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,

      addItem: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === item.variantId);

          // Item já no carrinho: atualiza o estoque conhecido e soma, sem passar dele
          if (existing) {
            return {
              isOpen: true,
              items: state.items.map((i) =>
                i.variantId === item.variantId
                  ? {
                      ...i,
                      stock: item.stock,
                      quantity: Math.min(i.quantity + quantity, item.stock),
                    }
                  : i,
              ),
            };
          }

          return {
            isOpen: true,
            items: [
              ...state.items,
              { ...item, quantity: Math.min(quantity, item.stock) },
            ],
          };
        }),

      setQuantity: (variantId, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.variantId === variantId
              ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock)) }
              : i,
          ),
        })),

      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),

      clear: () => set({ items: [] }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    {
      name: "essencia-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }), // a gaveta não é salva
    },
  ),
);