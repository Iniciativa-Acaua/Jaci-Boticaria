import { Suspense } from "react";
import CatalogSkeleton from "@/components/catalog/CatalogSkeleton";
import CatalogView from "@/components/catalog/CatalogView";
import type { SearchParams } from "@/lib/domain/catalog-params";

export default function CatalogoPage({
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