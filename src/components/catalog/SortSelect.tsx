"use client";

import { ChevronDown } from "lucide-react";
import { SORTS } from "@/lib/domain/catalog-params";
import { useUrlState } from "@/lib/hooks/use-url-state";

// Seletor de ordenação do catálogo; grava ?ordenar= na URL. Usado na barra de ferramentas de CatalogView.
// value: ordenação atual; "novos" é o padrão e por isso não aparece na URL. O rótulo "Ordenar por" some no mobile.
export default function SortSelect({ value }: { value: string }) {
  const { update } = useUrlState();

  return (
    <label className="relative ml-auto flex items-center gap-2 text-sm">
      <span className="hidden text-ink/60 sm:inline">Ordenar por</span>
      <select
        value={value}
        onChange={(e) =>
          update((p) => {
            if (e.target.value === "novos") p.delete("ordenar");
            else p.set("ordenar", e.target.value);
          })
        }
        className="appearance-none rounded-full border border-ink/15 bg-white py-2 pl-4 pr-9 text-sm outline-none transition hover:border-rose focus:border-rose focus:ring-4 focus:ring-rose/15"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 text-ink/50"
      />
    </label>
  );
}