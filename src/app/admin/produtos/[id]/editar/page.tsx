import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import EditProductForm from "@/components/admin/EditProductForm";
import {
  getAdminCategories,
  getProductForEdit,
  isUuid,
} from "@/lib/queries/admin";

type Props = { params: Promise<{ id: string }> };

async function Content({ params }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const data = await getProductForEdit(id);
  if (!data) notFound();

  const categories = await getAdminCategories(data.type);

  return (
    <>
      <Link
        href="/admin/produtos"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 transition hover:text-rose"
      >
        <ArrowLeft size={16} /> Voltar para os produtos
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            {data.type === "perfume" ? "Perfume" : "Roupa"}
          </p>
          <h1 className="mt-1 font-serif text-4xl">Editar produto</h1>
          <p className="mt-1 text-sm text-ink/60">{data.name}</p>
        </div>

        <Link
          href={`/produto/${data.slug}`}
          target="_blank"
          className="flex items-center gap-1.5 text-sm text-rose hover:underline"
        >
          Ver na loja <ExternalLink size={14} />
        </Link>
      </div>

      <div className="mt-8">
        <EditProductForm productId={id} data={data} categories={categories} />
      </div>
    </>
  );
}

export default function EditProductPage({ params }: Props) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-blush" />}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}