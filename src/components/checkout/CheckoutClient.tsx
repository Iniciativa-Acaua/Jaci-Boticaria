"use client";

import {
  Check,
  Lock,
  Loader2,
  MapPin,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  placeOrderAction,
  quoteCartAction,
  type QuoteLine,
  type QuoteResult,
} from "@/app/checkout/actions";
import type { MpCardToken } from "@/lib/checkout/mp-client";
import type { PaymentProviderId } from "@/lib/checkout/payment/types";
import { detectCardBrand, onlyDigits } from "@/lib/domain/card";
import {
  calcShipping,
  formatAddressLine,
  formatZip,
  PAYMENT_METHOD_LABELS,
  SHIPPING_OPTIONS,
  type AddressDTO,
  type PaymentMethodId,
  type ShippingOptionId,
} from "@/lib/domain/checkout";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import { formatPrice } from "@/lib/utils/format";
import { useCart, type CartItem } from "@/store/cart";
import AddressStep from "./AddressStep";
import OrderSummary from "./OrderSummary";
import PaymentStep, { type CardForm } from "./PaymentStep";

const STEPS = [
  { id: "entrega", label: "Entrega" },
  { id: "pagamento", label: "Pagamento" },
  { id: "revisao", label: "Revisão" },
] as const;

type StepId = (typeof STEPS)[number]["id"];

const EMPTY_ITEMS: CartItem[] = [];

const EMPTY_CARD: CardForm = {
  number: "",
  holderName: "",
  expiry: "",
  cvv: "",
};

// Mantém o carrinho local com o preço e o estoque atuais do servidor
function syncCartFromQuote(lines: QuoteLine[]) {
  const state = useCart.getState();
  const findLine = (variantId: string) =>
    lines.find((l) => l.variantId === variantId);

  const needsSync = state.items.some((item) => {
    const line = findLine(item.variantId);
    return (
      line &&
      line.productId !== null &&
      (line.stock !== item.stock || line.unitPrice !== item.price)
    );
  });
  if (!needsSync) return;

  useCart.setState({
    items: state.items.map((item) => {
      const line = findLine(item.variantId);
      if (!line || line.productId === null) return item;
      return { ...item, stock: line.stock, price: line.unitPrice };
    }),
  });
}

function ReviewBlock({
  icon: Icon,
  title,
  onEdit,
  children,
}: {
  icon: typeof MapPin;
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-cream/40 p-4 ring-1 ring-ink/10 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-medium">
          <Icon size={17} className="text-rose" /> {title}
        </h3>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-medium text-rose underline-offset-2 hover:underline"
        >
          Alterar
        </button>
      </div>
      <div className="mt-2 space-y-0.5 text-sm text-ink/70">{children}</div>
    </section>
  );
}

export default function CheckoutClient({
  customer,
  initialAddresses,
  paymentProvider,
  mpPublicKey,
}: {
  customer: { name: string; email: string };
  initialAddresses: AddressDTO[];
  paymentProvider: PaymentProviderId;
  mpPublicKey?: string;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const storeItems = useCart((s) => s.items);
  const items = useMemo(
    () => (hydrated ? storeItems : EMPTY_ITEMS),
    [hydrated, storeItems],
  );

  const [step, setStep] = useState<StepId>("entrega");
  const [addresses, setAddresses] = useState(initialAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    () =>
      initialAddresses.find((a) => a.isDefault)?.id ??
      initialAddresses[0]?.id ??
      null,
  );
  const [shippingOptionId, setShippingOptionId] =
    useState<ShippingOptionId>("standard");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("pix");
  const [card, setCard] = useState<CardForm>(EMPTY_CARD);
  const [installments, setInstallments] = useState(1);
  const [payerCpf, setPayerCpf] = useState("");
  // Token do cartão gerado pelo MP.js (só no provedor Mercado Pago)
  const [cardToken, setCardToken] = useState<MpCardToken | null>(null);

  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quoteNonce, setQuoteNonce] = useState(0);
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState<string | null>(null);

  const [placing, setPlacing] = useState(false);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [placeIssues, setPlaceIssues] = useState<string[] | null>(null);
  const [placed, setPlaced] = useState(false);

  // Recota no servidor (preços, estoque e cupom ao vivo) sempre que o carrinho
  // ou o cupom mudam
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    const timer = setTimeout(
      async () => {
        if (cancelled) return;

        if (items.length === 0) {
          setQuote(null);
          setQuoteError(null);
          setQuoting(false);
          return;
        }

        setQuoting(true);
        try {
          const res = await quoteCartAction({
            items: items.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
            couponCode: couponCode ?? undefined,
          });
          if (cancelled) return;
          if (res.ok) {
            setQuote(res.quote);
            setQuoteError(null);
            syncCartFromQuote(res.quote.lines);
          } else {
            setQuote(null);
            setQuoteError(res.error);
          }
        } catch {
          if (!cancelled) {
            setQuoteError(
              "Não foi possível calcular o pedido. Tente novamente.",
            );
          }
        } finally {
          if (!cancelled) setQuoting(false);
        }
      },
      items.length === 0 ? 0 : 200,
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hydrated, items, couponCode, quoteNonce]);

  const subtotal = quote?.subtotal ?? 0;
  const shipping = calcShipping(shippingOptionId, subtotal);
  const discount = quote?.coupon?.discount ?? 0;
  const total = Math.max(0, subtotal + shipping - discount);
  const hasIssues = quote ? quote.lines.some((l) => !l.available) : false;
  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? null;

  const paymentSummary = useMemo(() => {
    if (paymentMethod === "credit_card") {
      const digits = onlyDigits(card.number);
      const brand = cardToken?.brand ?? detectCardBrand(digits);
      const last4 = cardToken?.last4 ?? digits.slice(-4);
      return `${brand} •••• ${last4} · ${installments}x de ${formatPrice(
        Math.round(total / installments),
      )} sem juros`;
    }
    return paymentMethod === "pix"
      ? "Código Pix gerado na confirmação do pedido"
      : "Linha digitável gerada na confirmação (vencimento em 3 dias)";
  }, [paymentMethod, card.number, cardToken, installments, total]);

  function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponCode(code);
    setQuoteNonce((n) => n + 1);
  }

  function removeCoupon() {
    setCouponInput("");
    setCouponCode(null);
    setQuoteNonce((n) => n + 1);
  }

  async function placeOrder() {
    if (!selectedAddress || !quote || placing) return;
    if (
      paymentProvider === "mercadopago" &&
      paymentMethod === "credit_card" &&
      !cardToken
    ) {
      setPlaceError("Volte à etapa de pagamento e valide o cartão novamente.");
      setStep("pagamento");
      return;
    }
    setPlacing(true);
    setPlaceError(null);
    setPlaceIssues(null);

    const payment =
      paymentProvider === "mercadopago"
        ? paymentMethod === "credit_card"
          ? {
              method: "credit_card" as const,
              cpf: payerCpf,
              card: {
                token: cardToken?.token ?? "",
                paymentMethodId: cardToken?.paymentMethodId ?? "",
                ...(cardToken?.issuerId ? { issuerId: cardToken.issuerId } : {}),
                ...(cardToken?.last4 ? { last4: cardToken.last4 } : {}),
                installments,
              },
            }
          : { method: paymentMethod, cpf: payerCpf }
        : paymentMethod === "credit_card"
          ? {
              method: "credit_card" as const,
              card: { ...card, installments },
            }
          : { method: paymentMethod };

    try {
      const res = await placeOrderAction({
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        addressId: selectedAddress.id,
        shippingOptionId,
        payment,
        // Só envia o cupom que foi validado na cotação atual
        couponCode: quote.coupon?.code,
      });

      if (res.ok) {
        setPlaced(true);
        useCart.getState().clear();
        router.push(`/pedido/${res.orderId}?novo=1`);
        return;
      }

      setPlaceError(res.error);
      setPlaceIssues(res.issues ?? null);
      // Preços/estoque podem ter mudado: recota para mostrar o estado atual
      setQuoteNonce((n) => n + 1);
    } catch {
      setPlaceError("Não foi possível finalizar o pedido. Tente novamente.");
    } finally {
      setPlacing(false);
    }
  }

  if (!hydrated || placed) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="h-[420px] animate-pulse rounded-3xl bg-blush" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-16 text-center">
          <ShoppingBag
            size={44}
            strokeWidth={1.2}
            className="mx-auto text-rose"
          />
          <h1 className="mt-4 font-serif text-3xl">Seu carrinho está vazio</h1>
          <p className="mt-2 text-sm text-ink/60">
            Adicione produtos ao carrinho para finalizar a compra.
          </p>
          <Link
            href="/catalogo"
            className="mt-6 inline-block rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
          >
            Explorar catálogo
          </Link>
        </div>
      </div>
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const nextDisabled =
    !selectedAddressId ||
    !quote ||
    quoting ||
    quote.lines.length === 0 ||
    hasIssues;
  const nextHint = !selectedAddressId
    ? "Selecione ou cadastre um endereço de entrega."
    : hasIssues
      ? "Resolva os itens com problema no resumo do pedido."
      : quoting
        ? "Atualizando valores..."
        : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">
          Checkout
        </p>
        <h1 className="mt-1 font-serif text-4xl">Finalizar compra</h1>
        <p className="mt-1 text-sm text-ink/60">
          Olá, {customer.name.split(" ")[0]}! Confira seus dados e conclua o
          pedido com segurança.
        </p>

        <ol className="mt-5 flex flex-wrap items-center gap-2">
          {STEPS.map((s, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex;
            return (
              <li key={s.id} className="flex items-center gap-2">
                {i > 0 && <span className="h-px w-5 bg-ink/15 sm:w-10" />}
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => done && setStep(s.id)}
                  aria-current={active ? "step" : undefined}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                    active
                      ? "bg-ink text-white"
                      : done
                        ? "text-ink hover:bg-blush"
                        : "cursor-default text-ink/40"
                  }`}
                >
                  <span
                    className={`flex size-5 items-center justify-center rounded-full text-[11px] ${
                      active
                        ? "bg-white/20"
                        : done
                          ? "bg-green-100 text-green-700"
                          : "bg-ink/10"
                    }`}
                  >
                    {done ? <Check size={12} /> : i + 1}
                  </span>
                  {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="min-w-0 space-y-5">
          {quoteError && (
            <p
              role="alert"
              className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {quoteError}
            </p>
          )}

          {step === "entrega" && (
            <AddressStep
              addresses={addresses}
              selectedId={selectedAddressId}
              onSelect={setSelectedAddressId}
              onCreated={({ address, addresses: list }) => {
                setAddresses(list);
                setSelectedAddressId(address.id);
              }}
              onNext={() => setStep("pagamento")}
              nextDisabled={nextDisabled}
              nextHint={nextHint}
              defaultRecipient={customer.name}
            />
          )}

          {step === "pagamento" && (
            <PaymentStep
              provider={paymentProvider}
              mpPublicKey={mpPublicKey}
              method={paymentMethod}
              onMethodChange={setPaymentMethod}
              card={card}
              onCardChange={(patch) => setCard((c) => ({ ...c, ...patch }))}
              installments={installments}
              onInstallmentsChange={setInstallments}
              payerCpf={payerCpf}
              onPayerCpfChange={setPayerCpf}
              total={total}
              onBack={() => setStep("entrega")}
              onNext={(token) => {
                setCardToken(token);
                setPlaceError(null);
                setPlaceIssues(null);
                setStep("revisao");
              }}
            />
          )}

          {step === "revisao" && (
            <section className="space-y-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-7">
              <div>
                <h2 className="font-serif text-2xl">Revisão do pedido</h2>
                <p className="mt-1 text-sm text-ink/60">
                  Confira os dados abaixo antes de finalizar.
                </p>
              </div>

              {selectedAddress && (
                <ReviewBlock
                  icon={MapPin}
                  title="Endereço de entrega"
                  onEdit={() => setStep("entrega")}
                >
                  <p className="font-medium text-ink">
                    {selectedAddress.recipient}
                    {selectedAddress.label ? ` · ${selectedAddress.label}` : ""}
                  </p>
                  <p>{formatAddressLine(selectedAddress)}</p>
                  <p className="text-ink/55">
                    CEP {formatZip(selectedAddress.zipCode)}
                  </p>
                </ReviewBlock>
              )}

              <ReviewBlock
                icon={Truck}
                title="Entrega"
                onEdit={() => setStep("entrega")}
              >
                <div className="space-y-2">
                  {SHIPPING_OPTIONS.map((o) => {
                    const price = calcShipping(o.id, subtotal);
                    const selected = o.id === shippingOptionId;
                    return (
                      <label
                        key={o.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                          selected
                            ? "border-rose bg-white ring-1 ring-rose"
                            : "border-ink/10 bg-white/60 hover:border-ink/25"
                        }`}
                      >
                        <input
                          type="radio"
                          name="shipping"
                          checked={selected}
                          onChange={() => setShippingOptionId(o.id)}
                          className="accent-rose"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-ink">
                            {o.label} · {o.eta}
                          </span>
                        </span>
                        <span className="text-sm font-semibold text-ink">
                          {price === 0 ? (
                            <span className="text-green-700">Grátis</span>
                          ) : (
                            formatPrice(price)
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </ReviewBlock>

              <ReviewBlock
                icon={Wallet}
                title="Pagamento"
                onEdit={() => setStep("pagamento")}
              >
                <p className="font-medium text-ink">
                  {PAYMENT_METHOD_LABELS[paymentMethod]}
                </p>
                <p>{paymentSummary}</p>
              </ReviewBlock>

              <div className="rounded-2xl bg-cream/60 p-4 text-sm">
                <div className="flex items-baseline justify-between">
                  <span className="text-ink/65">
                    Total ({quote?.lines.reduce((s, l) => s + (l.available ? l.quantity : 0), 0) ?? 0}{" "}
                    {quote?.lines.reduce((s, l) => s + (l.available ? l.quantity : 0), 0) === 1
                      ? " item"
                      : " itens"}
                    )
                  </span>
                  <span className="font-serif text-3xl">
                    {formatPrice(total)}
                  </span>
                </div>
                {quote?.coupon && (
                  <p className="mt-1 text-xs text-green-700">
                    Cupom {quote.coupon.code} aplicado (- {formatPrice(discount)})
                  </p>
                )}
              </div>

              {placeError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-red-50 p-4 text-sm text-red-700"
                >
                  <p className="font-medium">{placeError}</p>
                  {placeIssues && placeIssues.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                      {placeIssues.map((issue, i) => (
                        <li key={i}>{issue}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={placeOrder}
                disabled={placing || quoting || !quote || hasIssues}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-medium text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-60"
              >
                {placing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Lock size={15} />
                )}
                {placing
                  ? "Processando pagamento..."
                  : `Finalizar pedido · ${formatPrice(total)}`}
              </button>
              <p className="text-center text-xs text-ink/50">
                Ao finalizar, você concorda com os termos de compra da loja.
              </p>
            </section>
          )}
        </div>

        <OrderSummary
          quote={quote}
          quoting={quoting}
          shipping={shipping}
          discount={discount}
          total={total}
          demo={paymentProvider === "simulated"}
          couponInput={couponInput}
          onCouponInputChange={setCouponInput}
          onApplyCoupon={applyCoupon}
          onRemoveCoupon={removeCoupon}
          onRemoveLine={(variantId) =>
            useCart.getState().removeItem(variantId)
          }
          onFixLine={(variantId, quantity) =>
            useCart.getState().setQuantity(variantId, quantity)
          }
        />
      </div>
    </div>
  );
}
