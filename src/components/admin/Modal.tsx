"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

// Modal genérico baseado no <dialog> nativo, usado nos formulários de novo cupom e novo usuário.

/**
 * Props: `open` controla a abertura (o pai guarda o estado); `onClose` é
 * chamado ao fechar por X, Esc ou clique no fundo; `title` é o título.
 */
export default function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  // Sincroniza a prop `open` com o estado do <dialog> (showModal/close são imperativos)
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // Clique no fundo escurecido fecha
        if (e.target === ref.current) onClose();
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-0 shadow-2xl backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
    >
      {/* Só monta o conteúdo aberto, então o formulário recomeça limpo a cada vez */}
      {open && (
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="text-ink/50 transition hover:text-ink"
            >
              <X size={22} />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}