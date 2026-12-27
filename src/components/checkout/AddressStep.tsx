"use client";

import { ArrowRight, Plus, Sparkles, Truck, Zap } from "lucide-react";
import { useState } from "react";
import { saveAddressAction } from "@/app/checkout/actions";
import {
  calcShipping,
  formatZip,
  FREE_SHIPPING_FROM,
  SHIPPING_OPTIONS,
  type AddressDTO,
  type ShippingOptionId,
} from "@/lib/domain/checkout";
import { formatPrice } from "@/lib/utils/format";
import AddressForm, { type AddressFormValues } from "./AddressForm";

type Props = {
  addresses: AddressDTO[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreated: (result: { address: AddressDTO; addresses: AddressDTO[] }) => void;
  shippingOptionId: ShippingOptionId;
  onShippingChange: (id: ShippingOptionId) => void;
  subtotal: number;
  onNext: () => void;
  nextDisabled: boolean;
  nextHint?: string | null;
  defaultRecipient?: string;
};

export default function AddressStep({
  addresses,
  selectedId,
  onSelect,
  onCreated,
  shippingOptionId,
  onShippingChange,
  subtotal,
  onNext,
  nextDisabled,
  nextHint,
  defaultRecipient,
}: Props) {
  const [showForm, setShowForm] = useState(addresses.length === 0);

  async function submitAddress(values: AddressFormValues) {
    const res = await saveAddressAction(values);
    if (!res.ok) return { ok: false as const, error: res.error };
    onCreated({ address: res.address, addresses: res.addresses });
    setShowForm(false);
    return { ok: true as const };
  }

  return (
    <section className="space-y-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-7">
      <div>
        <h2 className="font-serif text-2xl">Endereço de entrega</h2>
        <p className="mt-1 text-sm text-ink/60">
          Escolha onde você quer receber o pedido.
        </p>
      </div>

      {addresses.length > 0 && (
        <div className="space-y-3">
          {addresses.map((a) => {
            const selected = a.id === selectedId;
            return (
              <label
                key={a.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition ${
                  selected
                    ? "border-rose bg-rose/5 ring-1 ring-rose"
                    : "border-ink/10 bg-cream/30 hover:border-ink/25"
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selected}
                  onChange={() => onSelect(a.id)}
                  className="mt-1 accent-rose"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {a.recipient}
                    {a.label && (
                      <span className="rounded-full bg-blush px-2 py-0.5 text-[11px] text-ink/70">
                        {a.label}
                      </span>
                    )}
                    {a.isDefault && (
                      <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-white">
                        Padrão
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-ink/65">
                    {a.street}, {a.number}
                    {a.complement ? ` · ${a.complement}` : ""}
                  </span>
                  <span className="block text-ink/65">
                    {a.neighborhood} — {a.city}/{a.state}
                  </span>
                  <span className="block text-ink/55">
                    CEP {formatZip(a.zipCode)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {showForm ? (
        <div className="rounded-2xl border border-ink/10 bg-cream/30 p-4 sm:p-5">
          <h3 className="mb-4 font-serif text-lg">
            {addresses.length === 0 ? "Cadastre seu endereço" : "Novo endereço"}
          </h3>
          <AddressForm
            key="new-address"
            defaultRecipient={defaultRecipient}
            showDefaultOption={addresses.length > 0}
            submitLabel="Salvar endereço"
            onCancel={
              addresses.length > 0 ? () => setShowForm(false) : undefined
            }
            onSubmit={submitAddress}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 px-4 py-3.5 text-sm text-ink/70 transition hover:border-rose hover:text-rose"
        >
          <Plus size={16} /> Adicionar novo endereço
        </button>
      )}

      <div className="space-y-3 border-t border-ink/10 pt-5">
        <div>
          <h3 className="flex items-center gap-2 font-serif text-xl">
            <Truck size={18} className="text-rose" /> Forma de entrega
          </h3>
          <p className="mt-1 text-sm text-ink/60">
            Escolha como prefere receber o pedido.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {SHIPPING_OPTIONS.map((o) => {
            const price = calcShipping(o.id, subtotal);
            const selected = o.id === shippingOptionId;
            const Icon = o.id === "express" ? Zap : Truck;
            return (
              <label
                key={o.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition ${
                  selected
                    ? "border-rose bg-rose/5 ring-1 ring-rose"
                    : "border-ink/10 bg-cream/30 hover:border-ink/25"
                }`}
              >
                <input
                  type="radio"
                  name="shipping"
                  checked={selected}
                  onChange={() => onShippingChange(o.id)}
                  className="mt-1 accent-rose"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Icon
                      size={16}
                      className={selected ? "text-rose" : "text-ink/45"}
                    />
                    {o.label}
                  </span>
                  <span className="mt-1 block text-xs text-ink/55">
                    Chega em {o.eta}
                  </span>
                </span>
                <span
                  className={`shrink-0 whitespace-nowrap text-sm font-semibold ${
                    price === 0 ? "text-green-700" : "text-ink"
                  }`}
                >
                  {price === 0 ? "Grátis" : formatPrice(price)}
                </span>
              </label>
            );
          })}
        </div>

        <p className="flex items-start gap-1.5 text-xs text-ink/55">
          {subtotal >= FREE_SHIPPING_FROM ? (
            <>
              <Sparkles size={13} className="mt-0.5 shrink-0 text-rose" />
              <span>Você ganhou a entrega padrão grátis!</span>
            </>
          ) : subtotal > 0 ? (
            <span>
              Faltam{" "}
              <strong className="font-medium text-ink/70">
                {formatPrice(FREE_SHIPPING_FROM - subtotal)}
              </strong>{" "}
              para a entrega padrão sair grátis.
            </span>
          ) : (
            <span>
              Entrega padrão grátis em compras acima de{" "}
              {formatPrice(FREE_SHIPPING_FROM)}.
            </span>
          )}
        </p>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-ink/55" aria-live="polite">
          {nextHint}
        </div>
        <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className="flex items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-50"
        >
          Continuar para pagamento <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
