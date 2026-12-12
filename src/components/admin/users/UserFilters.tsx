"use client";

import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import FilterSelect from "@/components/admin/FilterSelect";
import { useUrlState } from "@/lib/hooks/use-url-state";

export default function UserFilters() {
  const { sp, pathname, update, router } = useUrlState();
  const urlQ = sp.get("q") ?? "";
  const [value, setValue] = useState(urlQ);

  // Pesquisa 400ms depois de parar de digitar
  useEffect(() => {
    if (value.trim() === urlQ) return;
    const t = setTimeout(
      () =>
        update((p) => {
          if (value.trim()) p.set("q", value.trim());
          else p.delete("q");
        }),
      400,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const set = (key: string) => (v: string) =>
    update((p) => (v ? p.set(key, v) : p.delete(key)));

  const hasFilters = ["q", "status", "tipo"].some((k) => sp.get(k));

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-56 flex-1 items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2.5 focus-within:border-rose focus-within:ring-4 focus-within:ring-rose/15">
        <Search size={16} className="text-ink/45" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Buscar por nome, e-mail ou ID..."
          aria-label="Buscar usuário"
          className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
        />
      </div>

      <FilterSelect label="Status" value={sp.get("status") ?? ""} onChange={set("status")}>
        <option value="">Todos os status</option>
        <option value="ativo">Ativos</option>
        <option value="bloqueado">Bloqueados</option>
      </FilterSelect>

      <FilterSelect label="Tipo" value={sp.get("tipo") ?? ""} onChange={set("tipo")}>
        <option value="">Todos os tipos</option>
        <option value="admin">Administradores</option>
        <option value="usuario">Usuários</option>
      </FilterSelect>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            router.replace(pathname, { scroll: false });
          }}
          className="flex items-center gap-1.5 rounded-full border border-rose px-4 py-2.5 text-sm text-rose transition hover:bg-rose hover:text-white"
        >
          <X size={15} /> Limpar filtros
        </button>
      )}
    </div>
  );
}