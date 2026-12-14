import { Suspense } from "react";
import CatalogSkeleton from "@/components/catalog/CatalogSkeleton";
import CatalogView from "@/components/catalog/CatalogView";
import type { SearchParams } from "@/lib/domain/catalog-params";

// Página do catálogo (/catalogo): filtros e ordenação vêm da query string.
// searchParams é uma Promise e só é lida dentro do CatalogView, sob Suspense.
export default function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CatalogView searchParams={searchParams} />
    </Suspense>
  );
}