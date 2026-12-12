"use client";

import { ChevronDown, FunnelX, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { COUPON_SORTS, PERCENT_PRESETS } from "@/lib/domain/coupons";
import { useUrlState } from "@/lib/hooks/use-url-state";

const selectClass =
  "w-full appearance-none rounded-full border border-ink/15 bg-white py-2.5 pl-4 pr-9 text-sm outline-none transition hover:border-rose focus:border-rose focus:ring-4 focus:ring-rose/15";

function Select({
  value,
  onChange,
  label,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-w-44 flex-1 sm:flex-none">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={selectClass}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink/50"
      />
    </div>
  );
}

export default function CouponFilters() {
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
    update((p) => {
      if (v && !(key === "ordenar" && v === "recentes")) p.set(key, v);
      else p.delete(key);
    });

  const hasFilters = ["q", "status", "desconto", "ordenar"].some((k) => sp.get(k));

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-56 flex-1 items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2.5 focus-within:border-rose focus-within:ring-4 focus-within:ring-rose/15">
        <Search size={16} className="text-ink/45" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Buscar por código..."
          aria-label="Buscar cupom por código"
          className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
        />
      </div>

      <Select label="Status" value={sp.get("status") ?? ""} onChange={set("status")}>
        <option value="">Todos os status</option>
        <option value="ativo">Ativos</option>
        <option value="inativo">Inativos</option>
        <option value="expirado">Expirados</option>
        <option value="esgotado">Esgotados</option>
      </Select>

      <Select label="Desconto" value={sp.get("desconto") ?? ""} onChange={set("desconto")}>
        <option value="">Todos os descontos</option>
        {PERCENT_PRESETS.map((p) => (
          <option key={p} value={p}>
            {p}%
          </option>
        ))}
        <option value="valor">Valor fixo (R$)</option>
      </Select>

      <Select
        label="Ordenar por"
        value={sp.get("ordenar") ?? "recentes"}
        onChange={set("ordenar")}
      >
        {COUPON_SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </Select>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            router.replace(pathname, { scroll: false });
          }}
          className="flex items-center gap-1.5 rounded-full border border-rose px-4 py-2.5 text-sm text-rose transition hover:bg-rose hover:text-white"
        >
          <FunnelX size={15} /> Limpar filtros
        </button>
      )}
    </div>
  );
}