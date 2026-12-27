import { CheckCircle2, Plus, Search, Tags } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import ProductsTable from "@/components/admin/ProductsTable";
import {
  getAdminCategoriesOverview,
  getAdminProducts,
  isUuid,
} from "@/lib/queries/admin";
import { PRODUCT_TYPES, type ProductType } from "@/lib/domain/product-options";

type Params = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Params> };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Content({ searchParams }: Props) {
  const sp = await searchParams;

  const q = one(sp.q)?.trim().slice(0, 80) || undefined;
  const type = PRODUCT_TYPES.find((t) => t === one(sp.tipo));
  const statusParam = one(sp.status);
  const status =
    statusParam === "ativos" || statusParam === "inativos" ? statusParam : undefined;
  const page = Math.max(1, parseInt(one(sp.page) ?? "1", 10) || 1);
  const catParam = one(sp.cat);
  const categoryId = catParam && isUuid(catParam) ? catParam : undefined;

  const [{ items, total, totalPages }, allCategories] = await Promise.all([
    getAdminProducts({ q, type, status, categoryId, page }),
    getAdminCategoriesOverview(),
  ]);

  const pageHref = (n: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (type) p.set("tipo", type);
    if (status) p.set("status", status);
    if (categoryId) p.set("cat", categoryId);
    if (n > 1) p.set("page", String(n));
    const qs = p.toString();
    return qs ? `/admin/produtos?${qs}` : "/admin/produtos";
  };

  const filtered = Boolean(q || type || status || categoryId);
  const selectClass =
    "min-w-0 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-rose focus:ring-4 focus:ring-rose/15";

  return (
    <>
      {one(sp.salvo) === "1" && (
        <p
          role="status"
          className="mb-6 flex items-center gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800"
        >
          <CheckCircle2 size={20} /> Alterações salvas.
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Catálogo
          </p>
          <h1 className="mt-1 font-serif text-4xl">Produtos</h1>
          <p className="mt-1 text-sm text-ink/60">
            {total} {total === 1 ? "produto" : "produtos"}
            {filtered && (total === 1 ? " encontrado" : " encontrados")}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <Link
            href="/admin/categorias"
            className="flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-3 text-sm font-medium transition hover:border-rose hover:text-rose sm:w-auto"
          >
            <Tags size={16} /> Categorias
          </Link>
          <Link
            href="/admin/produtos/novo"
            className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-rose sm:w-auto"
          >
            <Plus size={16} /> Novo produto
          </Link>
        </div>
      </div>

      {/* Formulário comum (GET): funciona sem JavaScript */}
      <form className="mt-6 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
        <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2.5 focus-within:border-rose focus-within:ring-4 focus-within:ring-rose/15 sm:min-w-60 sm:flex-1">
          <Search size={16} className="shrink-0 text-ink/45" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar por nome, marca ou SKU"
            aria-label="Buscar produtos"
            className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-ink/40"
          />
        </div>

        <select
          name="tipo"
          defaultValue={type ?? ""}
          aria-label="Tipo"
          className={`${selectClass} col-span-2 w-full sm:col-span-1 sm:w-auto`}
        >
          <option value="">Todos os tipos</option>
          <option value="perfume">Perfumes</option>
          <option value="roupa">Roupas</option>
        </select>

        <select
          name="status"
          defaultValue={status ?? ""}
          aria-label="Status"
          className={`${selectClass} col-span-2 w-full sm:col-span-1 sm:w-auto`}
        >
          <option value="">Todos os status</option>
          <option value="ativos">Ativos</option>
          <option value="inativos">Inativos</option>
        </select>

        <select
          name="cat"
          defaultValue={categoryId ?? ""}
          aria-label="Categoria"
          className={`${selectClass} col-span-2 w-full sm:col-span-1 sm:w-auto`}
        >
          <option value="">Todas as categorias</option>
          {(["perfume", "roupa"] as ProductType[]).map((t) => {
            const group = allCategories.filter((c) => c.type === t);
            if (!group.length) return null;
            return (
              <optgroup
                key={t}
                label={t === "perfume" ? "Perfumes" : "Roupas"}
              >
                {group.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>

        <button
          type="submit"
          className="col-span-2 rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm transition hover:border-rose hover:text-rose sm:col-span-1"
        >
          Filtrar
        </button>

        {filtered && (
          <Link
            href="/admin/produtos"
            className="col-span-2 text-center text-sm text-rose hover:underline sm:col-span-1"
          >
            Limpar
          </Link>
        )}
      </form>

      <div className="mt-6">
        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-20 text-center">
            <p className="font-serif text-2xl">Nenhum produto por aqui</p>
            <p className="mt-1 text-sm text-ink/60">
              {filtered
                ? "Tente outra busca ou limpe os filtros."
                : "Cadastre o primeiro produto da loja."}
            </p>
          </div>
        ) : (
          <ProductsTable items={items} />
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Paginação"
          className="mt-8 flex items-center justify-center gap-4"
        >
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="rounded-full border border-ink/20 bg-white px-5 py-2 text-sm transition hover:border-rose hover:text-rose"
            >
              ← Anterior
            </Link>
          ) : (
            <span className="px-5 py-2 text-sm text-ink/30">← Anterior</span>
          )}

          <span className="text-sm text-ink/60">
            Página <strong className="text-ink">{page}</strong> de {totalPages}
          </span>

          {page < totalPages ? (
            <Link
              href={pageHref(page + 1)}
              className="rounded-full border border-ink/20 bg-white px-5 py-2 text-sm transition hover:border-rose hover:text-rose"
            >
              Próxima →
            </Link>
          ) : (
            <span className="px-5 py-2 text-sm text-ink/30">Próxima →</span>
          )}
        </nav>
      )}
    </>
  );
}

export default function AdminProductsPage({ searchParams }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-blush" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}