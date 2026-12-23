"use client";

import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";
import { saveAddressAction } from "@/app/checkout/actions";
import { formatZip, type AddressDTO } from "@/lib/domain/checkout";
import AddressForm, { type AddressFormValues } from "./AddressForm";

type Props = {
  addresses: AddressDTO[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreated: (result: { address: AddressDTO; addresses: AddressDTO[] }) => void;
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
