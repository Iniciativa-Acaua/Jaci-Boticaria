import { notFound } from "next/navigation";
import { Suspense } from "react";
import AdminOrderActions from "@/components/admin/orders/AdminOrderActions";
import AdminOrderDetail from "@/components/admin/orders/AdminOrderDetail";
import { isUuid } from "@/lib/queries/admin";
import { getAdminOrder } from "@/lib/queries/order";

type Props = { params: Promise<{ id: string }> };

async function Content({ params }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const order = await getAdminOrder(id);
  if (!order) notFound();

  return (
    <>
    {order.paymentMeta?.refundNeeded && (
      <p role="alert" className="mb-4 rounded-2xl bg-red-50 p-4 text-sm font-medium text-red-700">
        Este pedido foi cancelado, mas o pagamento entrou. Faça o estorno no painel do Mercado Pago.
      </p>
    )}
    <AdminOrderDetail
      order={order}
      actions={
        <AdminOrderActions
          orderId={order.id}
          status={order.status}
          canSyncPayment={
            order.paymentMeta?.provider === "mercadopago" &&
            (order.status === "pending" || order.status === "paid")
          }
        />
      }
    />
    </>
  );
}

export default function AdminOrderPage({ params }: Props) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-3xl bg-blush" />
        }
      >
        <Content params={params} />
      </Suspense>
    </main>
  );
}
