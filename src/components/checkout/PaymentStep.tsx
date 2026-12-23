"use client";

import {
  ArrowLeft,
  ArrowRight,
  Barcode,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import type { PaymentProviderId } from "@/lib/checkout/payment/types";
import { tokenizeCard, type MpCardToken } from "@/lib/checkout/mp-client";
import {
  detectCardBrand,
  formatCardNumber,
  formatExpiry,
  onlyDigits,
  validateCard,
} from "@/lib/domain/card";
import {
  MAX_INSTALLMENTS,
  PAYMENT_METHODS,
  type PaymentMethodId,
} from "@/lib/domain/checkout";
import { formatCpf, isValidCpf } from "@/lib/domain/cpf";
import { formatPrice } from "@/lib/utils/format";

export type CardForm = {
  number: string;
  holderName: string;
  expiry: string;
  cvv: string;
};

type Props = {
  provider: PaymentProviderId;
  mpPublicKey?: string;
  method: PaymentMethodId;
  onMethodChange: (method: PaymentMethodId) => void;
  card: CardForm;
  onCardChange: (patch: Partial<CardForm>) => void;
  installments: number;
  onInstallmentsChange: (n: number) => void;
  payerCpf: string;
  onPayerCpfChange: (value: string) => void;
  total: number;
  onBack: () => void;
  onNext: (cardToken: MpCardToken | null) => void;
};

const METHOD_ICONS = {
  pix: QrCode,
  credit_card: CreditCard,
  boleto: Barcode,
} as const;

export default function PaymentStep({
  provider,
  mpPublicKey,
  method,
  onMethodChange,
  card,
  onCardChange,
  installments,
  onInstallmentsChange,
  payerCpf,
  onPayerCpfChange,
  total,
  onBack,
  onNext,
}: Props) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const digits = onlyDigits(card.number);
  const brand = digits.length >= 4 ? detectCardBrand(digits) : null;

  async function handleNext() {
    if (busy) return;
    setError(null);

    if (provider === "mercadopago" && !isValidCpf(payerCpf)) {
      setError("Informe um CPF válido para o pagador.");
      return;
    }

    if (method === "credit_card") {
      const problem = validateCard(card);
      if (problem) {
        setError(problem);
        return;
      }
      if (installments < 1 || installments > MAX_INSTALLMENTS) {
        setError("Escolha o parcelamento");
        return;
      }

      if (provider === "mercadopago") {
        setBusy(true);
        let token: MpCardToken;
        try {
          token = await tokenizeCard({
            publicKey: mpPublicKey ?? "",
            card,
            cpf: payerCpf,
          });
        } catch (e) {
          setBusy(false);
          setError(
            e instanceof Error
              ? e.message
              : "Não foi possível validar o cartão.",
          );
          return;
        }
        setBusy(false);
        onNext(token);
        return;
      }
    }

    onNext(null);
  }

  return (
    <section className="space-y-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-7">
      <div>
        <h2 className="font-serif text-2xl">Pagamento</h2>
        <p className="mt-1 text-sm text-ink/60">
          Escolha a forma de pagamento para concluir o pedido.
        </p>
      </div>

      <div className="grid gap-3">
        {PAYMENT_METHODS.map((m) => {
          const Icon = METHOD_ICONS[m.id];
          const selected = method === m.id;
          return (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm transition ${
                selected
                  ? "border-rose bg-rose/5 ring-1 ring-rose"
                  : "border-ink/10 bg-cream/30 hover:border-ink/25"
              }`}
            >
              <input
                type="radio"
                name="payment"
                checked={selected}
                onChange={() => {
                  onMethodChange(m.id);
                  setError(null);
                }}
                className="accent-rose"
              />
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                  selected ? "bg-rose text-white" : "bg-blush text-rose"
                }`}
              >
                <Icon size={19} strokeWidth={1.6} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{m.label}</span>
                <span className="block text-xs text-ink/55">{m.description}</span>
              </span>
            </label>
          );
        })}
      </div>

      {provider === "mercadopago" && (
        <div className="rounded-2xl border border-ink/10 bg-cream/30 p-4 sm:p-5">
          <Field
            label="CPF do pagador"
            hint="Usado na emissão do Pix, boleto e cartão"
            className="sm:max-w-xs"
          >
            <input
              className={inputClass}
              value={payerCpf}
              onChange={(e) => onPayerCpfChange(formatCpf(e.target.value))}
              placeholder="000.000.000-00"
              inputMode="numeric"
              autoComplete="off"
            />
          </Field>
        </div>
      )}

      {method === "credit_card" && (
        <div className="space-y-4 rounded-2xl border border-ink/10 bg-cream/30 p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Número do cartão" className="sm:col-span-2">
              <div className="relative">
                <input
                  className={`${inputClass} pr-16`}
                  value={card.number}
                  onChange={(e) =>
                    onCardChange({ number: formatCardNumber(e.target.value) })
                  }
                  placeholder="0000 0000 0000 0000"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  aria-label="Número do cartão"
                />
                {brand && (
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full bg-blush px-2 py-0.5 text-[11px] font-medium text-ink/70">
                    {brand}
                  </span>
                )}
              </div>
            </Field>

            <Field label="Nome impresso no cartão" className="sm:col-span-2">
              <input
                className={inputClass}
                value={card.holderName}
                onChange={(e) => onCardChange({ holderName: e.target.value })}
                placeholder="Como está no cartão"
                autoComplete="cc-name"
                maxLength={80}
              />
            </Field>

            <Field label="Validade">
              <input
                className={inputClass}
                value={card.expiry}
                onChange={(e) =>
                  onCardChange({ expiry: formatExpiry(e.target.value) })
                }
                placeholder="MM/AA"
                inputMode="numeric"
                autoComplete="cc-exp"
              />
            </Field>

            <Field label="CVV">
              <input
                className={inputClass}
                value={card.cvv}
                onChange={(e) =>
                  onCardChange({ cvv: onlyDigits(e.target.value).slice(0, 4) })
                }
                placeholder="123"
                inputMode="numeric"
                autoComplete="cc-csc"
              />
            </Field>

            <Field label="Parcelamento" className="sm:col-span-2">
              <select
                className={inputClass}
                value={installments}
                onChange={(e) => onInstallmentsChange(Number(e.target.value))}
              >
                {Array.from({ length: MAX_INSTALLMENTS }, (_, i) => i + 1).map(
                  (n) => (
                    <option key={n} value={n}>
                      {n}x de {formatPrice(Math.round(total / n))} sem juros
                    </option>
                  ),
                )}
              </select>
            </Field>
          </div>
        </div>
      )}

      {method === "pix" && (
        <p className="rounded-2xl bg-cream/50 p-4 text-sm text-ink/65">
          Ao finalizar, você receberá um código Pix para pagamento. O pedido fica
          aguardando a confirmação até a aprovação.
        </p>
      )}

      {method === "boleto" && (
        <p className="rounded-2xl bg-cream/50 p-4 text-sm text-ink/65">
          Ao finalizar, você receberá a linha digitável do boleto, com vencimento
          em 3 dias. O pedido é confirmado após o pagamento.
        </p>
      )}

      <p className="flex gap-2 rounded-xl bg-cream/70 p-3 text-xs text-ink/60">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-rose" />
        {provider === "mercadopago"
          ? "Pagamento processado com segurança pelo Mercado Pago. Os dados do cartão são enviados direto para eles e não são armazenados na loja."
          : "Pagamento de demonstração: nenhuma cobrança real é feita. Os dados do cartão não são armazenados — guardamos apenas bandeira, últimos 4 dígitos e parcelas."}
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          disabled={busy}
          className="flex items-center justify-center gap-2 rounded-full border border-ink/20 px-6 py-3 text-sm transition hover:border-ink/40 disabled:opacity-60"
        >
          <ArrowLeft size={16} /> Voltar
        </button>
        <button
          type="button"
          onClick={handleNext}
          disabled={busy}
          className="flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy && <Loader2 size={16} className="animate-spin" />}
          {busy ? "Validando cartão..." : "Revisar pedido"}{" "}
          {!busy && <ArrowRight size={16} />}
        </button>
      </div>
    </section>
  );
}
