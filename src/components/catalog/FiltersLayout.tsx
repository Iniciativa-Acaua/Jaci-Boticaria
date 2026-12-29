"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

// Estrutura da página do catálogo: no desktop (lg) os filtros ficam numa coluna lateral fixa;
// no mobile viram uma gaveta que desliza da esquerda, aberta pelo botão "Filtros". Usado em CatalogView.
/**
 * Props:
 * - toolbar: contador de produtos e ordenação, exibidos ao lado do botão de filtros.
 * - filters: conteúdo do painel de filtros (FilterPanel).
 * - activeCount: quantidade de filtros ativos, mostrada como selo no botão (mobile).
 * - total: total de produtos, usado no texto do botão "Ver N produtos" da gaveta.
 * - children: grade de produtos e paginação.
 */
export default function FiltersLayout({
  toolbar,
  filters,
  activeCount,
  total,
  children,
}: {
  toolbar: ReactNode;
  filters: ReactNode;
  activeCount: number;
  total: number;
  children: ReactNode;
}) {
  // Controla apenas a gaveta mobile; no desktop o painel está sempre visível
  const [open, setOpen] = useState(false);

  // Esc fecha a gaveta e a página de trás não rola enquanto ela está aberta
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        {/* Botão que abre a gaveta de filtros: só aparece abaixo de lg */}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 rounded-full border border-ink/20 bg-white px-4 py-2 text-sm transition hover:border-rose hover:text-rose lg:hidden"
        >
          <SlidersHorizontal size={16} />
          Filtros
          {activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-rose text-[11px] font-semibold text-white">
              {activeCount}
            </span>
          )}
        </button>
        {toolbar}
      </div>

      <div className="lg:grid lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
        {/* Fundo escurecido atrás da gaveta (mobile); clicar nele fecha a gaveta */}
        <div
          onClick={() => setOpen(false)}
          aria-hidden
          className={`fixed inset-0 z-40 bg-ink/50 lg:hidden ${open ? "" : "hidden"}`}
        />

        {/* Mobile: gaveta fixa que entra pela esquerda (invisible evita foco quando fechada). Desktop: coluna sticky de 260px */}
        <aside
          aria-label="Filtros"
          className={`fixed inset-y-0 left-0 z-50 flex w-[88%] max-w-sm flex-col bg-cream shadow-2xl transition-[transform,visibility] duration-300 lg:sticky lg:top-4 lg:z-auto lg:max-h-[calc(100vh-2rem)] lg:w-auto lg:max-w-none lg:translate-x-0 lg:rounded-2xl lg:border lg:border-ink/10 lg:bg-white lg:shadow-sm ${
            open ? "translate-x-0" : "-translate-x-full max-lg:invisible"
          }`}
        >
          {/* Cabeçalho da gaveta (somente mobile) */}
          <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4 lg:hidden">
            <span className="font-serif text-xl">Filtrar produtos</span>
            <button onClick={() => setOpen(false)} aria-label="Fechar filtros">
              <X size={22} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">{filters}</div>

          {/* Rodapé da gaveta (somente mobile): fecha e mostra quantos produtos o filtro retornou */}
          <div className="border-t border-ink/10 p-4 lg:hidden">
            <button
              onClick={() => setOpen(false)}
              className="w-full rounded-full bg-ink py-3 text-sm font-medium text-white transition hover:bg-rose"
            >
              Ver {total} {total === 1 ? "produto" : "produtos"}
            </button>
          </div>
        </aside>

        <div>{children}</div>
      </div>
    </div>
  );
}