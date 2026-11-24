"use client";

import { useRouter } from "next/navigation";
import type { EditableProduct } from "@/lib/admin-queries";
import type { CategoryOption } from "./form-utils";
import PerfumeForm from "./PerfumeForm";
import RoupaForm from "./RoupaForm";

export default function EditProductForm({
  productId,
  data,
  categories,
}: {
  productId: string;
  data: EditableProduct;
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const done = () => router.push("/admin/produtos?salvo=1");

  return data.type === "perfume" ? (
    <PerfumeForm
      categories={categories}
      initial={data}
      productId={productId}
      onDone={done}
    />
  ) : (
    <RoupaForm
      categories={categories}
      initial={data}
      productId={productId}
      onDone={done}
    />
  );
}