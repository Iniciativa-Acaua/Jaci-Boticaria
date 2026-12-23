import {
  ArrowLeft,
  Check,
  CreditCard,
  MapPin,
  Package,
  ReceiptText,
  Truck,
  User,
} from "lucide-react";
import Link from "next/link";
import CopyPill from "@/components/account/CopyPill";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import {
  formatAddressLine,
  formatZip,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
} from "@/lib/domain/checkout";
import type { OrderDTO } from "@/lib/queries/order";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";

const FLOW: OrderStatus[] = ["pending", "paid", "shipped", "delivered"];

const TIMELINE_LABELS: Record<OrderStatus, string> = {
  pending: "Pedido recebido",
  paid: "Pagamento aprovado",
  shipped: "Enviado ao cliente",
  delivered: "Entregue",
  canceled: "Pedido cancelado",
};

function StatusBox({ order }: { order: OrderDTO }) {
  const stages: OrderStatus[] =
    order.status === "canceled" ? ["pending", "canceled"] : FLOW;
  const currentIndex = stages.indexOf(order.status);
  const paidAt = order.paymentMeta?.paidAt;

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-serif text-xl">
          <Truck size={19} className="text-rose" /> Status
        </h2>
        <OrderStatusBadge status={order.status} />
      </div>

      <ol className="mt-4 space-y-4">
        {stages.map((stage, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          const meta = ORDER_STATUS_META[stage];
          return (
            <li key={stage} className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                  done
                    ? "bg-green-100 text-green-700"
                    : active
                      ? meta.className
                      : "bg-ink/5"
                }`}
              >
                {done ? (
                  <Check size={13} />
                ) : (
                  <span
                    className={`size-2 rounded-full ${active ? meta.dot : "bg-ink/20"}`}
                  />
                )}
              </span>
              <div>
                <p
                  className={`text-sm ${
                    active
                      ? "font-medium text-ink"
                      : done
                        ? "text-ink/70"
                        : "text-ink/40"
                  }`}
                >
                  {TIMELINE_LABELS[stage]}
                </p>
                {i === 0 && (
                  <p className="text-xs text-ink/45">
                    {formatDateTime(order.createdAt)}
                  </p>
                )}
                {active && i > 0 && (
                  <p className="text-xs text-ink/45">
                    Atualizado em {formatDateTime(order.updatedAt)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {paidAt && (
        <p className="mt-4 border-t border-ink/10 pt-3 text-xs text-ink/50">
          Pago em {formatDateTime(paidAt)}
        </p>
      )}
    </section>
  );
}

function ItemsBox({ order }: { order: OrderDTO }) {
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-serif text-xl">
          <Package size={19} className="text-rose" /> Itens para separar
        </h2>
        <span className="rounded-full bg-blush px-3 py-1 text-xs font-medium text-ink/70">
          {units} {units === 1 ? "unidade" : "unidades"}
        </span>
      </div>

      <ul className="mt-4 divide-y divide-ink/10">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
            <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-blush">
              {item.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image}
                  alt={item.name}
                  className="size-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{item.name}</p>
              {item.label && <p className="text-xs text-ink/55">{item.label}</p>}
              <p className="mt-1 text-xs text-ink/55">
                {item.quantity} × {formatPrice(item.unitPrice)}
              </p>
            </div>
            <span className="whitespace-nowrap text-sm font-semibold tabular-nums">
              {formatPrice(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>

      <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink/65">Subtotal</dt>
          <dd>{formatPrice(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink/65">Entrega</dt>
          <dd>
            {order.shipping === 0 ? (
              <span className="font-medium text-green-700">Grátis</span>
            ) : (
              formatPrice(order.shipping)
            )}
          </dd>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between text-green-700">
            <dt>Desconto{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
            <dd>- {formatPrice(order.discount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="font-serif text-2xl tabular-nums">
            {formatPrice(order.total)}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function PaymentBox({ order }: { order: OrderDTO }) {
  const meta = order.paymentMeta;
  const provider =
    meta?.provider === "mercadopago"
      ? "Mercado Pago"
      : meta?.provider === "simulated"
        ? "Simulado"
        : null;

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <ReceiptText size={19} className="text-rose" /> Pagamento
      </h2>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-xs text-ink/55">Forma de pagamento</dt>
          <dd className="font-medium">
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </dd>
        </div>
        {meta?.card && (
          <>
            <div>
              <dt className="text-xs text-ink/55">Cartão</dt>
              <dd className="flex items-center gap-1.5 font-medium">
                <CreditCard size={14} className="text-ink/45" />
                {meta.card.brand} •••• {meta.card.last4}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink/55">Parcelamento</dt>
              <dd className="font-medium">
                {meta.card.installments}x de{" "}
                {formatPrice(Math.round(order.total / meta.card.installments))}
              </dd>
            </div>
          </>
        )}
        {provider && (
          <div>
            <dt className="text-xs text-ink/55">Processado por</dt>
            <dd className="font-medium">{provider}</dd>
          </div>
        )}
        {order.paymentMethod === "boleto" && meta?.boleto && order.status === "pending" && (
          <div>
            <dt className="text-xs text-ink/55">Vencimento do boleto</dt>
            <dd className="font-medium">{formatDate(meta.boleto.dueDate)}</dd>
          </div>
        )}
      </dl>

      {order.status === "canceled" ? (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          Pagamento não será cobrado: o pedido foi cancelado
          {meta?.canceledAt ? ` em ${formatDateTime(meta.canceledAt)}` : ""}.
        </p>
      ) : order.status === "pending" ? (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Aguardando confirmação do pagamento. Assim que o cliente pagar, o
          status muda automaticamente para “Pagamento aprovado”.
          {order.paymentMethod === "credit_card" &&
            " O pagamento está em análise pela operadora do cartão."}
          {order.pixExpired && " O prazo do Pix expirou."}
        </p>
      ) : (
        <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">
          Pagamento confirmado
          {meta?.paidAt ? ` em ${formatDateTime(meta.paidAt)}` : ""}.
        </p>
      )}

      {meta?.paymentId && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-cream/70 px-3 py-2">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-ink/45">
              ID do pagamento
            </p>
            <code className="block truncate text-xs text-ink/75">
              {meta.paymentId}
            </code>
          </div>
          <CopyPill text={meta.paymentId} />
        </div>
      )}

      {meta?.simulated && (
        <p className="mt-3 text-xs text-ink/45">
          Pagamento simulado para demonstração — nenhuma cobrança real foi feita.
        </p>
      )}
    </section>
  );
}

function DeliveryBox({ order }: { order: OrderDTO }) {
  const addressLine = formatAddressLine({
    street: order.shipStreet,
    number: order.shipNumber,
    complement: order.shipComplement,
    neighborhood: order.shipNeighborhood,
    city: order.shipCity,
    state: order.shipState,
  });
  const fullAddress = `${order.shipRecipient}\n${addressLine}\nCEP ${formatZip(order.shipZipCode)}`;

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <MapPin size={19} className="text-rose" /> Endereço de entrega
      </h2>
      <div className="mt-3 space-y-0.5 text-sm text-ink/70">
        <p className="font-medium text-ink">{order.shipRecipient}</p>
        <p>{addressLine}</p>
        <p className="text-ink/50">CEP {formatZip(order.shipZipCode)}</p>
      </div>
      <div className="mt-3">
        <CopyPill text={fullAddress} />
      </div>
    </section>
  );
}

function CustomerBox({
  customer,
}: {
  customer: NonNullable<OrderDTO["customer"]>;
}) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <User size={19} className="text-rose" /> Cliente
      </h2>
      <div className="mt-3 space-y-0.5 text-sm text-ink/70">
        <p className="font-medium text-ink">{customer.name}</p>
        <a href={`mailto:${customer.email}`} className="block break-all transition hover:text-rose">
          {customer.email}
        </a>
        {customer.phone && <p>{customer.phone}</p>}
      </div>
    </section>
  );
}

export default function AdminOrderDetail({
  order,
  actions,
}: {
  order: OrderDTO;
  actions?: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <Link
        href="/admin/pedidos"
        className="inline-flex items-center gap-1.5 text-sm text-ink/60 transition hover:text-rose"
      >
        <ArrowLeft size={16} /> Voltar para pedidos
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Painel · Pedido
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 font-serif text-3xl sm:text-4xl">
            Pedido #{order.number} <OrderStatusBadge status={order.status} />
          </h1>
          <p className="mt-1 text-sm text-ink/55">
            Feito em {formatDateTime(order.createdAt)} ·{" "}
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </p>
        </div>
        {actions}
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="min-w-0 space-y-5">
          <ItemsBox order={order} />
          <PaymentBox order={order} />
        </div>

        <aside className="space-y-5">
          <StatusBox order={order} />
          <DeliveryBox order={order} />
          {order.customer && <CustomerBox customer={order.customer} />}
        </aside>
      </div>
    </div>
  );
}
