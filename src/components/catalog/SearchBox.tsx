"use client";

import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useUrlState } from "@/lib/hooks/use-url-state";

export default function SearchBox() {
  const { sp, update } = useUrlState();
  const urlValue = sp.get("q") ?? "";
  const [value, setValue] = useState(urlValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const autoFocus = sp.get("buscar") === "1";

  // Se o filtro mudar por fora (chip, "limpar tudo"), acompanha, sem atrapalhar quem está digitando
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setValue(urlValue);
  }, [urlValue]);

  // Pesquisa 400ms depois de parar de digitar
  useEffect(() => {
    if (value.trim() === urlValue) return;
    const t = setTimeout(() => {
      update((p) => {
        if (value.trim()) p.set("q", value.trim());
        else p.delete("q");
      });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        update((p) => {
          if (value.trim()) p.set("q", value.trim());
          else p.delete("q");
        });
      }}
      className="flex items-center gap-3 rounded-full bg-white px-5 py-3.5 shadow-md shadow-rose/10 ring-1 ring-ink/5 transition focus-within:ring-2 focus-within:ring-rose"
    >
      <Search size={20} className="shrink-0 text-ink/50" />
      <input
        ref={inputRef}
        autoFocus={autoFocus}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Buscar por nome ou marca..."
        aria-label="Buscar produtos"
        className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            inputRef.current?.focus();
          }}
          aria-label="Limpar busca"
          className="text-ink/40 transition hover:text-ink"
        >
          <X size={18} />
        </button>
      )}
    </form>
  );
}