import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/db";
import { categories } from "@/db/schema";
import ProductForm from "@/components/admin/ProductForm";

async function FormLoader() {
  // Dado dinâmico: busca as categorias a cada requisição (não no build).
  await connection();
  const list = await db
    .select({ id: categories.id, name: categories.name, type: categories.type })
    .from(categories)
    .orderBy(categories.name);

  return <ProductForm categories={list} />;
}

function FormSkeleton() {
  return (
    <div className="mt-8 grid animate-pulse gap-4 sm:grid-cols-2">
      <div className="h-24 rounded-2xl bg-ink/5" />
      <div className="h-24 rounded-2xl bg-ink/5" />
    </div>
  );
}

export default function NewProductPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10 xl:max-w-6xl">
      <Link
        href="/admin/produtos"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 transition hover:text-rose"
      >
        <ArrowLeft size={16} /> Voltar para os produtos
      </Link>

      <p className="text-xs font-medium uppercase tracking-widest text-rose">
        Catálogo
      </p>
      <h1 className="mt-1 font-serif text-4xl">Novo produto</h1>
      <p className="mt-2 text-sm text-ink/60">
        Siga os passos, preencha os dados e acompanhe a prévia de como o
        produto fica na loja. Campos com{" "}
        <span className="font-medium text-rose">*</span> são obrigatórios.
      </p>

      <Suspense fallback={<FormSkeleton />}>
        <FormLoader />
      </Suspense>
    </main>
  );
}