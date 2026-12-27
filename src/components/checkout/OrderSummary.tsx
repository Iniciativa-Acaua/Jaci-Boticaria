"use client";

import { Info, Loader2, Ticket, X } from "lucide-react";
import type { QuoteResult } from "@/app/checkout/actions";
import { FREE_SHIPPING_FROM } from "@/lib/domain/checkout";
import { formatPrice } from "@/lib/utils/format";

type Props = {
  quote: QuoteResult | null;
  quoting: boolean;
  shipping: number;
  shippingLabel?: string;
  discount: number;
  total: number;
  demo: boolean;
  couponInput: string;
  onCouponInputChange: (value: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  onRemoveLine: (variantId: string) => void;
  onFixLine: (variantId: string, quantity: number) => void;
};

export default function OrderSummary({
  quote,
  quoting,
  shipping,
  shippingLabel,
  discount,
  total,
  demo,
  couponInput,
  onCouponInputChange,
  onApplyCoupon,
  onRemoveCoupon,
  onRemoveLine,
  onFixLine,
}: Props) {
  const subtotal = quote?.subtotal ?? 0;
  const missingForFreeShipping = FREE_SHIPPING_FROM - subtotal;

  return (
    <aside className="min-w-0 space-y-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6 lg:sticky lg:top-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl">Resumo do pedido</h2>
        {quoting && quote && (
          <span className="flex items-center gap-1 text-xs text-ink/50">
            <Loader2 size={12} className="animate-spin" /> Atualizando
          </span>
        )}
      </div>

      {!quote ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="size-16 animate-pulse rounded-xl bg-blush" />
              <div className="flex-1 space-y-2 py-1">
                <div className="h-3 w-3/4 animate-pulse rounded bg-blush" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-blush" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="max-h-[320px] space-y-4 overflow-y-auto pr-1">
          {quote.lines.map((line) => (
            <li key={line.variantId} className="flex gap-3">
              <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-blush">
                {line.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={line.image}
                    alt={line.name}
                    className="size-full object-cover"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 text-sm">
                <p className="line-clamp-2 font-medium">{line.name}</p>
                {line.label && (
                  <p className="text-xs text-ink/55">{line.label}</p>
                )}
                <p className="text-xs text-ink/55">
                  {line.quantity} × {formatPrice(line.unitPrice)}
                </p>

                {line.issue && (
                  <div className="mt-1.5 rounded-lg bg-red-50 p-2 text-xs text-red-700">
                    <p>{line.issue}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {line.canAdjust && line.stock > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onFixLine(line.variantId, Math.min(line.stock, 99))
                          }
                          className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-rose"
                        >
                          Ajustar para {Math.min(line.stock, 99)}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveLine(line.variantId)}
                        className="rounded-full border border-red-300 px-2.5 py-1 text-[11px] font-medium text-red-700 transition hover:bg-red-100"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <span className="whitespace-nowrap text-sm font-semibold">
                {formatPrice(line.lineTotal)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 border-t border-ink/10 pt-4">
        {quote?.coupon ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-sm text-green-800">
            <span className="flex min-w-0 items-center gap-2">
              <Ticket size={15} className="shrink-0" />
              <span className="truncate font-medium">{quote.coupon.code}</span>
              <span className="shrink-0 text-xs">({quote.coupon.label})</span>
            </span>
            <button
              type="button"
              onClick={onRemoveCoupon}
              aria-label="Remover cupom"
              className="shrink-0 text-green-700 transition hover:text-green-900"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onApplyCoupon();
            }}
            className="flex gap-2"
          >
            <input
              value={couponInput}
              onChange={(e) => onCouponInputChange(e.target.value)}
              placeholder="Cupom de desconto"
              aria-label="Cupom de desconto"
              maxLength={40}
              className="min-w-0 flex-1 rounded-xl border border-ink/10 bg-cream/40 px-3.5 py-2 text-sm uppercase outline-none transition placeholder:normal-case placeholder:text-ink/35 focus:border-rose focus:bg-white focus:ring-4 focus:ring-rose/15"
            />
            <button
              type="submit"
              disabled={quoting || !couponInput.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-ink/20 px-4 py-2 text-xs font-medium transition hover:border-rose hover:text-rose disabled:cursor-not-allowed disabled:opacity-50"
            >
              {quoting && !quote?.coupon && (
                <Loader2 size={13} className="animate-spin" />
              )}
              Aplicar
            </button>
          </form>
        )}
        {quote?.couponError && (
          <p className="text-xs text-red-600">{quote.couponError}</p>
        )}
      </div>

      <dl className="space-y-2 border-t border-ink/10 pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-ink/65">Subtotal</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink/65">
            Entrega
            {shippingLabel && (
              <span className="block text-xs text-ink/45">{shippingLabel}</span>
            )}
          </dt>
          <dd>
            {shipping === 0 ? (
              <span className="font-medium text-green-700">Grátis</span>
            ) : (
              formatPrice(shipping)
            )}
          </dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-green-700">
            <dt>Desconto</dt>
            <dd>- {formatPrice(discount)}</dd>
          </div>
        )}
        {missingForFreeShipping > 0 && subtotal > 0 && (
          <p className="rounded-lg bg-blush/60 px-3 py-2 text-xs text-ink/65">
            Faltam {formatPrice(missingForFreeShipping)} para ganhar a entrega
            padrão grátis.
          </p>
        )}
        <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="font-serif text-2xl">{formatPrice(total)}</dd>
        </div>
      </dl>

      <p className="flex gap-2 rounded-xl bg-cream/70 p-3 text-xs text-ink/60">
        <Info size={14} className="mt-0.5 shrink-0 text-rose" />
        {demo
          ? "Ambiente de demonstração: o pagamento é simulado e nenhuma cobrança real será feita."
          : "Pagamento processado com segurança pelo Mercado Pago. Seus dados ficam protegidos."}
      </p>
    </aside>
  );
}
