"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { CatalogFacets } from "@/lib/domain/catalog-params";
import { formatPrice } from "@/lib/utils/format";
import { GENDER_LABELS, GENDER_VALUES } from "@/lib/domain/product-options";
import { useUrlState } from "@/lib/hooks/use-url-state";

const TYPES = [
  { value: "", label: "Todos" },
  { value: "perfume", label: "Perfumes" },
  { value: "roupa", label: "Roupas" },
];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group border-b border-ink/10 py-4 first:pt-0 last:border-0">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={16}
          className="text-ink/50 transition group-open:rotate-180"
        />
      </summary>
      <div className="mt-3 space-y-2">{children}</div>
    </details>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink/80 transition hover:text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 rounded accent-rose"
      />
      {label}
    </label>
  );
}

export default function FilterPanel({
  facets,
  activeCount,
}: {
  facets: CatalogFacets;
  activeCount: number;
}) {
  const { sp, pathname, pending, update, router } = useUrlState();

  const has = (key: string, value: string) => sp.getAll(key).includes(value);

  // Liga/desliga um valor de um filtro de múltipla escolha
  const toggle = (key: string, value: string) =>
    update((p) => {
      const current = p.getAll(key);
      p.delete(key);
      (current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value]
      ).forEach((v) => p.append(key, v));
    });

  // Liga/desliga um filtro simples (promoção, estoque, destaques)
  const flag = (key: string) =>
    update((p) => (p.get(key) === "1" ? p.delete(key) : p.set(key, "1")));

  const tipo = sp.get("tipo") ?? "";
  const [min, max] = [sp.get("min") ?? "", sp.get("max") ?? ""];
  const range = facets.priceRange;

  return (
    <div className={`transition-opacity ${pending ? "opacity-60" : ""}`}>
      <div className="mb-4 flex items-center justify-between lg:mb-5">
        <h2 className="font-serif text-xl">Filtros</h2>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => router.replace(pathname, { scroll: false })}
            className="text-sm text-rose hover:underline"
          >
            Limpar ({activeCount})
          </button>
        )}
      </div>

      <Group title="Tipo">
        <div className="flex rounded-full bg-blush p-1">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() =>
                update((p) => {
                  if (t.value) p.set("tipo", t.value);
                  else p.delete("tipo");
                  // Categoria, tamanho e volume dependem do tipo
                  p.delete("categoria");
                  p.delete("tamanho");
                  p.delete("volume");
                })
              }
              className={`flex-1 rounded-full px-2 py-1.5 text-sm transition ${
                tipo === t.value
                  ? "bg-ink text-white shadow"
                  : "text-ink/70 hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Ofertas">
        <Check
          label="Em promoção"
          checked={sp.get("promo") === "1"}
          onChange={() => flag("promo")}
        />
        <Check
          label="Disponíveis em estoque"
          checked={sp.get("estoque") === "1"}
          onChange={() => flag("estoque")}
        />
        <Check
          label="Destaques da semana"
          checked={sp.get("destaques") === "1"}
          onChange={() => flag("destaques")}
        />
      </Group>

      {facets.categories.length > 0 && (
        <Group title="Categoria">
          {facets.categories.map((c) => (
            <Check
              key={c.slug}
              label={c.name}
              checked={has("categoria", c.slug)}
              onChange={() => toggle("categoria", c.slug)}
            />
          ))}
        </Group>
      )}

      <Group title="Preço">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            update((p) => {
              for (const key of ["min", "max"] as const) {
                const v = String(fd.get(key) ?? "").trim();
                if (v) p.set(key, v);
                else p.delete(key);
              }
            });
          }}
          className="space-y-2"
        >
          <div className="flex items-center gap-2">
            {/* key: reinicia o campo quando o filtro é limpo por outro lugar */}
            <input
              key={`min-${min}`}
              name="min"
              type="number"
              min={0}
              inputMode="decimal"
              defaultValue={min}
              placeholder="Mín."
              aria-label="Preço mínimo em reais"
              className="w-full rounded-lg border border-ink/15 bg-cream/40 px-3 py-2 text-sm outline-none focus:border-rose focus:ring-4 focus:ring-rose/15"
            />
            <span className="text-ink/40">–</span>
            <input
              key={`max-${max}`}
              name="max"
              type="number"
              min={0}
              inputMode="decimal"
              defaultValue={max}
              placeholder="Máx."
              aria-label="Preço máximo em reais"
              className="w-full rounded-lg border border-ink/15 bg-cream/40 px-3 py-2 text-sm outline-none focus:border-rose focus:ring-4 focus:ring-rose/15"
            />
          </div>
          {range && (
            <p className="text-xs text-ink/50">
              De {formatPrice(range.min)} a {formatPrice(range.max)}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-full border border-ink/20 py-2 text-sm transition hover:border-rose hover:text-rose"
          >
            Aplicar
          </button>
        </form>
      </Group>

      {facets.sizes.length > 0 && (
        <Group title="Tamanho">
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggle("tamanho", s)}
                aria-pressed={has("tamanho", s)}
                className={`min-w-11 rounded-full border px-3 py-1.5 text-sm transition ${
                  has("tamanho", s)
                    ? "border-ink bg-ink text-white"
                    : "border-ink/20 hover:border-rose hover:text-rose"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </Group>
      )}

      {facets.volumes.length > 0 && (
        <Group title="Volume">
          <div className="flex flex-wrap gap-2">
            {facets.volumes.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => toggle("volume", String(v))}
                aria-pressed={has("volume", String(v))}
                className={`rounded-full border px-3 py-1.5 text-sm transition ${
                  has("volume", String(v))
                    ? "border-ink bg-ink text-white"
                    : "border-ink/20 hover:border-rose hover:text-rose"
                }`}
              >
                {v}ml
              </button>
            ))}
          </div>
        </Group>
      )}

      <Group title="Gênero">
        {GENDER_VALUES.map((g) => (
          <Check
            key={g}
            label={GENDER_LABELS[g]}
            checked={has("genero", g)}
            onChange={() => toggle("genero", g)}
          />
        ))}
      </Group>

      {facets.brands.length > 0 && (
        <Group title="Marca">
          <BrandList
            brands={facets.brands}
            checked={(b) => has("marca", b)}
            onToggle={(b) => toggle("marca", b)}
          />
        </Group>
      )}
    </div>
  );
}

// Lista de marcas com busca, para quando houver muitas
function BrandList({
  brands,
  checked,
  onToggle,
}: {
  brands: string[];
  checked: (b: string) => boolean;
  onToggle: (b: string) => void;
}) {
  const [term, setTerm] = useState("");
  const shown = brands.filter((b) =>
    b.toLowerCase().includes(term.trim().toLowerCase()),
  );

  return (
    <>
      {brands.length > 8 && (
        <input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Buscar marca"
          aria-label="Buscar marca"
          className="mb-1 w-full rounded-lg border border-ink/15 bg-cream/40 px-3 py-2 text-sm outline-none focus:border-rose focus:ring-4 focus:ring-rose/15"
        />
      )}
      <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
        {shown.map((b) => (
          <Check key={b} label={b} checked={checked(b)} onChange={() => onToggle(b)} />
        ))}
        {shown.length === 0 && (
          <p className="text-sm text-ink/50">Nenhuma marca encontrada.</p>
        )}
      </div>
    </>
  );
}