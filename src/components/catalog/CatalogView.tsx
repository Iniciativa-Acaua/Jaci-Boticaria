import { ChevronRight, SearchX, X } from "lucide-react";
import Link from "next/link";
import ProductCard from "@/components/product/ProductCard";
import {
  parseFilters,
  type SearchParams,
} from "@/lib/domain/catalog-params";
import { getFavoriteIds } from "@/lib/queries/favorite";
import { formatPrice } from "@/lib/utils/format";
import { GENDER_LABELS } from "@/lib/domain/product-options";
import { getCatalog, getCatalogFacets } from "@/lib/queries/catalog";
import FilterPanel from "./FilterPanel";
import FiltersLayout from "./FiltersLayout";
import SearchBox from "./SearchBox";
import SortSelect from "./SortSelect";

// Página do catálogo (server component): lê os filtros da URL, busca produtos e facetas no banco
// e monta cabeçalho com busca, chips de filtros ativos, grade de produtos e paginação.
// Usado na rota /catalogo.

// Monta um link do catálogo a partir da URL atual com uma alteração
function buildHref(sp: SearchParams, edit: (p: URLSearchParams) => void) {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (value === undefined) continue;
    (Array.isArray(value) ? value : [value]).forEach((v) => p.append(key, v));
  }
  edit(p);
  const qs = p.toString();
  return qs ? `/catalogo?${qs}` : "/catalogo";
}

// Remove um filtro (ou só um valor dele) e volta para a página 1
const removing = (key: string, value?: string) => (p: URLSearchParams) => {
  if (value === undefined) {
    p.delete(key);
  } else {
    const rest = p.getAll(key).filter((v) => v !== value);
    p.delete(key);
    rest.forEach((v) => p.append(key, v));
  }
  p.delete("page");
};

// searchParams é uma Promise (Next 16) e precisa ser aguardada antes do uso
export default async function CatalogView({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);

  // Consultas independentes em paralelo; as facetas dependem do tipo, e favIds marca os corações da grade
  const [facets, { items, total, totalPages }, favIds] = await Promise.all([
    getCatalogFacets(filters.type),
    getCatalog(filters),
    getFavoriteIds(),
  ]);

  // Chips dos filtros ativos: cada um é um link para a mesma URL sem aquele filtro.
  // A quantidade de chips também serve como contador de filtros ativos no botão e no painel.
  const chips: { label: string; href: string }[] = [];
  const chip = (label: string, key: string, value?: string) =>
    chips.push({ label, href: buildHref(sp, removing(key, value)) });

  if (filters.q) chip(`“${filters.q}”`, "q");
  if (filters.type) chip(filters.type === "perfume" ? "Perfumes" : "Roupas", "tipo");
  if (filters.featured) chip("Destaques", "destaques");
  if (filters.onSale) chip("Em promoção", "promo");
  if (filters.inStock) chip("Em estoque", "estoque");
  for (const slug of filters.categories) {
    chip(facets.categories.find((c) => c.slug === slug)?.name ?? slug, "categoria", slug);
  }
  for (const g of filters.genders) chip(GENDER_LABELS[g], "genero", g);
  for (const s of filters.sizes) chip(`Tamanho ${s}`, "tamanho", s);
  for (const v of filters.volumes) chip(`${v}ml`, "volume", String(v));
  for (const b of filters.brands) chip(b, "marca", b);
  if (filters.minPrice || filters.maxPrice) {
    const from = filters.minPrice ? `de ${formatPrice(filters.minPrice)}` : "";
    const to = filters.maxPrice ? `até ${formatPrice(filters.maxPrice)}` : "";
    chips.push({
      label: [from, to].filter(Boolean).join(" "),
      href: buildHref(sp, (p) => {
        p.delete("min");
        p.delete("max");
        p.delete("page");
      }),
    });
  }

  // Título e subtítulo mudam conforme a busca, destaques ou tipo selecionado
  const title = filters.q
    ? `Resultados para “${filters.q}”`
    : filters.featured
      ? "Destaques da Semana"
      : filters.type === "perfume"
        ? "Perfumes"
        : filters.type === "roupa"
          ? "Roupas"
          : "Catálogo";

  const subtitle =
    filters.type === "perfume"
      ? "Fragrâncias importadas e nacionais para todos os estilos."
      : filters.type === "roupa"
        ? "Estilo e elegância em cada detalhe."
        : "Perfumes e roupas para todos os momentos.";

  // Link para outra página mantendo os filtros; a página 1 não leva ?page na URL
  const goTo = (page: number) =>
    buildHref(sp, (p) => {
      if (page > 1) p.set("page", String(page));
      else p.delete("page");
    });

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6">
      {/* Cabeçalho com busca */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blush via-[#f9e4e8] to-[#f2c6d2] px-6 py-8 sm:px-10 sm:py-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-12 size-64 rounded-full bg-white/40 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 left-1/3 size-48 rounded-full bg-rose/20 blur-3xl"
        />

        <div className="relative">
          <nav
            aria-label="Você está em"
            className="mb-3 flex items-center gap-1.5 text-xs text-ink/60"
          >
            <Link href="/" className="hover:text-rose">
              Início
            </Link>
            <ChevronRight size={12} />
            <span className="text-ink">Catálogo</span>
          </nav>

          <h1 className="font-serif text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-2 text-sm text-ink/65 sm:text-base">{subtitle}</p>

          <div className="mt-6 max-w-2xl">
            <SearchBox />
          </div>
        </div>
      </section>

      {/* Filtros (gaveta no mobile, lateral no desktop), barra com contador/ordenação e resultados */}
      <FiltersLayout
        activeCount={chips.length}
        total={total}
        filters={<FilterPanel facets={facets} activeCount={chips.length} />}
        toolbar={
          <>
            <p className="text-sm text-ink/60">
              <strong className="font-semibold text-ink">{total}</strong>{" "}
              {total === 1 ? "produto" : "produtos"}
            </p>
            <SortSelect value={filters.sort} />
          </>
        }
      >
        {chips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                scroll={false}
                aria-label={`Remover filtro ${c.label}`}
                className="group flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-sm text-white transition hover:bg-rose"
              >
                {c.label}
                <X size={14} className="opacity-70 group-hover:opacity-100" />
              </Link>
            ))}
            <Link
              href="/catalogo"
              className="px-2 text-sm text-rose hover:underline"
            >
              Limpar tudo
            </Link>
          </div>
        )}

        {/* Estado vazio (com ou sem filtros) ou grade: 2 colunas no mobile, 3 a partir de md */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
            <SearchX size={48} strokeWidth={1} className="text-rose" />
            <p className="mt-4 font-serif text-2xl">Nada por aqui</p>
            <p className="mt-1 max-w-sm text-sm text-ink/60">
              {chips.length > 0
                ? "Nenhum produto combina com esses filtros. Tente remover algum deles."
                : "Ainda não há produtos cadastrados."}
            </p>
            {chips.length > 0 && (
              <Link
                href="/catalogo"
                className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
              >
                Limpar filtros
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} liked={favIds.includes(p.id)} />
            ))}
          </div>
        )}

        {/* Paginação: botões inativos nas extremidades */}
        {totalPages > 1 && (
          <nav
            aria-label="Paginação"
            className="mt-10 flex items-center justify-center gap-4"
          >
            {filters.page > 1 ? (
              <Link
                href={goTo(filters.page - 1)}
                className="rounded-full border border-ink/20 bg-white px-5 py-2 text-sm transition hover:border-rose hover:text-rose"
              >
                ← Anterior
              </Link>
            ) : (
              <span className="px-5 py-2 text-sm text-ink/30">← Anterior</span>
            )}

            <span className="text-sm text-ink/60">
              Página <strong className="text-ink">{filters.page}</strong> de{" "}
              {totalPages}
            </span>

            {filters.page < totalPages ? (
              <Link
                href={goTo(filters.page + 1)}
                className="rounded-full border border-ink/20 bg-white px-5 py-2 text-sm transition hover:border-rose hover:text-rose"
              >
                Próxima →
              </Link>
            ) : (
              <span className="px-5 py-2 text-sm text-ink/30">Próxima →</span>
            )}
          </nav>
        )}
      </FiltersLayout>
    </div>
  );
}