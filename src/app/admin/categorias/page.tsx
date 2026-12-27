import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import CategoriesManager from "@/components/admin/CategoriesManager";
import { getAdminCategoriesOverview } from "@/lib/queries/admin";

async function Content() {
  const categories = await getAdminCategoriesOverview();

  return (
    <>
      <Link
        href="/admin/produtos"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 transition hover:text-rose"
      >
        <ArrowLeft size={16} /> Voltar para os produtos
      </Link>

      <div>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">
          Catálogo
        </p>
        <h1 className="mt-1 font-serif text-4xl">Categorias</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink/60">
          Cada categoria pertence a Perfumes ou Roupas. Ela aparece nos filtros
          da loja quando tem produtos ativos. Categorias com produtos não podem
          ser excluídas: mova os produtos antes.
        </p>
      </div>

      <div className="mt-8">
        <CategoriesManager categories={categories} />
      </div>
    </>
  );
}

export default function AdminCategoriesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-3xl bg-blush" />}
      >
        <Content />
      </Suspense>
    </main>
  );
}
