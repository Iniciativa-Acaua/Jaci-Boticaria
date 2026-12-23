import { notFound } from "next/navigation";
import { Suspense } from "react";
import OrderView from "@/components/order/OrderView";
import { requireUser } from "@/lib/auth/guard";
import { getOrderForUser } from "@/lib/queries/order";
import { UUID_RE } from "@/lib/validators/checkout";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ novo?: string | string[] }>;
};

async function Content({ params, searchParams }: Props) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const user = await requireUser(`/pedido/${id}`);
  const [order, sp] = await Promise.all([
    getOrderForUser(user.id, id),
    searchParams,
  ]);
  if (!order) notFound();

  const novo = Array.isArray(sp.novo) ? sp.novo[0] : sp.novo;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <OrderView
        order={order}
        isNew={novo === "1"}
        backHref="/conta/pedidos"
        backLabel="Meus pedidos"
      />
    </div>
  );
}

export default function OrderPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="h-[480px] animate-pulse rounded-3xl bg-blush" />
        </div>
      }
    >
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
