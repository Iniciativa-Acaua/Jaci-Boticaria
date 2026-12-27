import {
  ArrowLeft,
  Barcode,
  Check,
  CreditCard,
  MapPin,
  Package,
  PartyPopper,
  QrCode,
  ReceiptText,
  Truck,
  User,
} from "lucide-react";
import Link from "next/link";
import CopyPill from "@/components/account/CopyPill";
import {
  formatAddressLine,
  formatZip,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
} from "@/lib/domain/checkout";
import type { OrderDTO } from "@/lib/queries/order";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";
import OrderStatusBadge from "./OrderStatusBadge";

const SIMULATED_NOTE =
  "Pagamento simulado para demonstração — nenhuma cobrança real é feita.";

const TIMELINE_LABELS: Record<OrderStatus, string> = {
  pending: "Pedido recebido",
  paid: "Pagamento aprovado",
  shipped: "Pedido enviado",
  delivered: "Pedido entregue",
  canceled: "Pedido cancelado",
};

const FLOW: OrderStatus[] = ["pending", "paid", "shipped", "delivered"];

function PaymentBox({ order }: { order: OrderDTO }) {
  const meta = order.paymentMeta;
  const simulated = Boolean(meta?.simulated);

  if (order.status === "canceled") {
    return (
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
        <h2 className="flex items-center gap-2 font-serif text-xl">
          <ReceiptText size={19} className="text-rose" /> Pagamento
        </h2>
        <p className="mt-2 text-sm text-ink/65">
          Este pedido foi cancelado
          {meta?.canceledAt ? ` em ${formatDateTime(meta.canceledAt)}` : ""}.
          Nenhuma cobrança será realizada.
        </p>
      </section>
    );
  }

  if (order.status === "pending" && meta?.statusDetail === "unconfirmed") {
    return (
      <p role="status" className="rounded-3xl bg-amber-50 p-5 text-sm text-amber-800">
        Ainda estamos confirmando este pagamento com o Mercado Pago. Não pague
        nem refaça o pedido agora; o status é atualizado automaticamente.
      </p>
    );
  }

  if (order.paymentMethod === "pix" && meta?.pix) {
    const expired = order.pixExpired;

    return (
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush text-rose">
            <QrCode size={19} />
          </span>
          <div>
            <h2 className="font-serif text-xl">Pague com Pix</h2>
            <p className="text-xs text-ink/55">Aprovação imediata após o pagamento</p>
          </div>
        </div>

        {order.status === "pending" ? (
          <>
            <p className="mt-4 text-sm text-ink/65">
              Copie o código abaixo ou escaneie o QR Code no app do seu banco. O
              código é válido até {formatDateTime(meta.pix.expiresAt)}.
            </p>
            {meta.pix.qrBase64 && (
              <div className="mt-4 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    meta.pix.qrBase64.startsWith("data:")
                      ? meta.pix.qrBase64
                      : `data:image/png;base64,${meta.pix.qrBase64}`
                  }
                  alt="QR Code Pix"
                  className="size-48 rounded-2xl bg-white p-2 ring-1 ring-ink/10"
                />
              </div>
            )}
            <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-cream/60 p-3 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 break-all text-xs text-ink/80">
                {meta.pix.code}
              </code>
              <CopyPill text={meta.pix.code} />
            </div>
            {expired && (
              <p className="mt-2 text-xs text-amber-700">
                O prazo para pagamento deste código expirou. Entre em contato
                com o suporte.
              </p>
            )}
          </>
        ) : (
          <p className="mt-4 text-sm text-green-700">
            Pagamento confirmado
            {meta.paidAt ? ` em ${formatDateTime(meta.paidAt)}` : ""}.
          </p>
        )}

        {simulated && <p className="mt-3 text-xs text-ink/45">{SIMULATED_NOTE}</p>}
      </section>
    );
  }

  if (order.paymentMethod === "boleto" && meta?.boleto) {
    return (
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush text-rose">
            <Barcode size={19} />
          </span>
          <div>
            <h2 className="font-serif text-xl">Pague com boleto</h2>
            <p className="text-xs text-ink/55">
              Vencimento em {formatDate(meta.boleto.dueDate)}
            </p>
          </div>
        </div>

        {order.status === "pending" ? (
          <>
            <p className="mt-4 text-sm text-ink/65">
              Copie a linha digitável e pague em qualquer banco ou lotérica. O
              pedido é confirmado após o pagamento.
            </p>
            <div className="mt-3 flex flex-col gap-2 rounded-2xl bg-cream/60 p-3 sm:flex-row sm:items-center">
              <code className="min-w-0 flex-1 break-all text-xs text-ink/80">
                {meta.boleto.line}
              </code>
              <CopyPill text={meta.boleto.line} />
            </div>
            {meta.boleto.url && (
              <a
                href={meta.boleto.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-4 py-2 text-xs font-medium transition hover:border-rose hover:text-rose"
              >
                Abrir boleto em PDF
              </a>
            )}
          </>
        ) : (
          <p className="mt-4 text-sm text-green-700">
            Pagamento confirmado
            {meta.paidAt ? ` em ${formatDateTime(meta.paidAt)}` : ""}.
          </p>
        )}

        {simulated && <p className="mt-3 text-xs text-ink/45">{SIMULATED_NOTE}</p>}
      </section>
    );
  }

  if (order.paymentMethod === "credit_card" && meta?.card) {
    return (
      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blush text-rose">
            <CreditCard size={19} />
          </span>
          <div>
            <h2 className="font-serif text-xl">Pagamento com cartão</h2>
            <p className="text-xs text-ink/55">
              {order.status === "pending"
                ? "Pagamento em análise"
                : "Pagamento aprovado"}
            </p>
          </div>
        </div>

        {order.status === "pending" && !simulated && (
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            O pagamento está sendo analisado pela operadora do cartão. Assim que
            for aprovado, o pedido será confirmado automaticamente.
          </p>
        )}

        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink/55">Cartão</dt>
            <dd className="font-medium">
              {meta.card.brand} •••• {meta.card.last4}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink/55">Parcelamento</dt>
            <dd className="font-medium">
              {meta.card.installments}x de{" "}
              {formatPrice(Math.round(order.total / meta.card.installments))} sem
              juros
            </dd>
          </div>
          {meta.paidAt && (
            <div>
              <dt className="text-xs text-ink/55">Aprovado em</dt>
              <dd className="font-medium">{formatDateTime(meta.paidAt)}</dd>
            </div>
          )}
        </dl>

        {simulated && <p className="mt-3 text-xs text-ink/45">{SIMULATED_NOTE}</p>}
      </section>
    );
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <ReceiptText size={19} className="text-rose" /> Pagamento
      </h2>
      <p className="mt-2 text-sm text-ink/65">
        Forma de pagamento: {PAYMENT_METHOD_LABELS[order.paymentMethod]}.
      </p>
    </section>
  );
}

function ItemsBox({ order }: { order: OrderDTO }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <Package size={19} className="text-rose" /> Itens do pedido
      </h2>

      <ul className="mt-4 divide-y divide-ink/10">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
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
              {item.slug ? (
                <Link
                  href={`/produto/${item.slug}`}
                  className="font-medium hover:text-rose"
                >
                  {item.name}
                </Link>
              ) : (
                <span className="font-medium">{item.name}</span>
              )}
              {item.label && (
                <p className="text-xs text-ink/55">{item.label}</p>
              )}
              <p className="mt-1 text-sm text-ink/65">
                {item.quantity} × {formatPrice(item.unitPrice)}
              </p>
            </div>
            <span className="whitespace-nowrap text-sm font-semibold">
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
            <dt>
              Desconto{order.couponCode ? ` (${order.couponCode})` : ""}
            </dt>
            <dd>- {formatPrice(order.discount)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="font-serif text-2xl">{formatPrice(order.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

function Timeline({ order }: { order: OrderDTO }) {
  const stages: OrderStatus[] =
    order.status === "canceled" ? ["pending", "canceled"] : FLOW;
  const currentIndex = stages.indexOf(order.status);

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
      <h2 className="flex items-center gap-2 font-serif text-xl">
        <Truck size={19} className="text-rose" /> Acompanhamento
      </h2>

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
    </section>
  );
}

export default function OrderView({
  order,
  isNew = false,
  backHref,
  backLabel,
  actions,
}: {
  order: OrderDTO;
  isNew?: boolean;
  backHref: string;
  backLabel: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-sm text-ink/60 transition hover:text-rose"
      >
        <ArrowLeft size={16} /> {backLabel}
      </Link>

      {isNew && (
        <div className="flex flex-col gap-3 rounded-3xl bg-green-50 p-5 ring-1 ring-green-200 sm:flex-row sm:items-center">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
            <PartyPopper size={20} />
          </span>
          <div>
            <p className="font-serif text-xl text-green-900">
              Pedido realizado com sucesso!
            </p>
            <p className="text-sm text-green-800/80">
              {order.status === "pending"
                ? "Agora é só concluir o pagamento para confirmarmos o pedido."
                : "Seu pagamento foi aprovado e o pedido já está sendo preparado."}
            </p>
          </div>
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Detalhes do pedido
          </p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 font-serif text-3xl sm:text-4xl">
            Pedido #{order.number}{" "}
            <OrderStatusBadge status={order.status} />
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
          <PaymentBox order={order} />
          <ItemsBox order={order} />
        </div>

        <aside className="space-y-5">
          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
            <h2 className="flex items-center gap-2 font-serif text-xl">
              <MapPin size={19} className="text-rose" /> Endereço de entrega
            </h2>
            <div className="mt-3 space-y-0.5 text-sm text-ink/70">
              <p className="font-medium text-ink">{order.shipRecipient}</p>
              <p>
                {formatAddressLine({
                  street: order.shipStreet,
                  number: order.shipNumber,
                  complement: order.shipComplement,
                  neighborhood: order.shipNeighborhood,
                  city: order.shipCity,
                  state: order.shipState,
                })}
              </p>
              <p className="text-ink/50">CEP {formatZip(order.shipZipCode)}</p>
            </div>
          </section>

          <Timeline order={order} />

          {order.customer && (
            <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
              <h2 className="flex items-center gap-2 font-serif text-xl">
                <User size={19} className="text-rose" /> Cliente
              </h2>
              <div className="mt-3 space-y-0.5 text-sm text-ink/70">
                <p className="font-medium text-ink">{order.customer.name}</p>
                <p>{order.customer.email}</p>
                {order.customer.phone && <p>{order.customer.phone}</p>}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
