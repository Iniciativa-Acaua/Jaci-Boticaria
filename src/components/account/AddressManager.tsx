"use client";

import { Loader2, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
  updateAddressAction,
} from "@/app/conta/enderecos/actions";
import AddressForm, {
  type AddressFormValues,
} from "@/components/checkout/AddressForm";
import {
  formatAddressLine,
  formatZip,
  type AddressDTO,
} from "@/lib/domain/checkout";

type Mode = { type: "list" } | { type: "new" } | { type: "edit"; id: string };

export default function AddressManager({
  initialAddresses,
  defaultRecipient,
  maxAddresses,
}: {
  initialAddresses: AddressDTO[];
  defaultRecipient: string;
  maxAddresses: number;
}) {
  const [addresses, setAddresses] = useState(initialAddresses);
  const [mode, setMode] = useState<Mode>({ type: "list" });
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const atLimit = addresses.length >= maxAddresses;

  async function submitNew(values: AddressFormValues) {
    const res = await createAddressAction(values);
    if (!res.ok) return { ok: false as const, error: res.error };
    setAddresses(res.addresses);
    setMode({ type: "list" });
    return { ok: true as const };
  }

  async function submitEdit(id: string, values: AddressFormValues) {
    const res = await updateAddressAction(id, values);
    if (!res.ok) return { ok: false as const, error: res.error };
    setAddresses(res.addresses);
    setMode({ type: "list" });
    return { ok: true as const };
  }

  async function makeDefault(id: string) {
    setError(null);
    setBusyId(id);
    const res = await setDefaultAddressAction(id);
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAddresses(res.addresses);
  }

  async function remove(id: string) {
    if (!window.confirm("Excluir este endereço?")) return;
    setError(null);
    setBusyId(id);
    const res = await deleteAddressAction(id);
    setBusyId(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAddresses(res.addresses);
    if (mode.type === "edit" && mode.id === id) setMode({ type: "list" });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          {addresses.length} de {maxAddresses} endereços salvos
        </p>
        {mode.type === "list" && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode({ type: "new" });
            }}
            disabled={atLimit}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Plus size={16} /> Adicionar endereço
          </button>
        )}
      </div>

      {atLimit && mode.type === "list" && (
        <p className="text-xs text-ink/55">
          Você atingiu o limite de endereços salvos. Exclua um para adicionar
          outro.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {mode.type === "new" && (
        <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
          <h2 className="mb-4 font-serif text-xl">Novo endereço</h2>
          <AddressForm
            key="new"
            defaultRecipient={defaultRecipient}
            showDefaultOption={addresses.length > 0}
            submitLabel="Salvar endereço"
            onCancel={() => setMode({ type: "list" })}
            onSubmit={submitNew}
          />
        </div>
      )}

      {addresses.length === 0 && mode.type === "list" ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-16 text-center">
          <MapPin size={44} strokeWidth={1} className="text-rose" />
          <p className="mt-3 font-medium">Nenhum endereço cadastrado</p>
          <p className="mt-1 max-w-sm text-sm text-ink/60">
            Adicione um endereço para agilizar suas próximas compras.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {addresses.map((a) => {
            const editing = mode.type === "edit" && mode.id === a.id;
            const busy = busyId === a.id;

            return (
              <li
                key={a.id}
                className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6"
              >
                {editing ? (
                  <>
                    <h2 className="mb-4 font-serif text-xl">Editar endereço</h2>
                    <AddressForm
                      key={a.id}
                      initial={a}
                      showDefaultOption={!a.isDefault}
                      submitLabel="Salvar alterações"
                      onCancel={() => setMode({ type: "list" })}
                      onSubmit={(values) => submitEdit(a.id, values)}
                    />
                  </>
                ) : (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 text-sm text-ink/70">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-ink">
                          {a.recipient}
                        </span>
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
                      </p>
                      <p className="mt-1.5">{formatAddressLine(a)}</p>
                      <p className="text-ink/50">CEP {formatZip(a.zipCode)}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {!a.isDefault && (
                        <button
                          type="button"
                          onClick={() => makeDefault(a.id)}
                          disabled={busy}
                          className="flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 transition hover:border-rose hover:text-rose disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Star size={13} />
                          )}
                          Tornar padrão
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setMode({ type: "edit", id: a.id });
                        }}
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 transition hover:border-ink/40 disabled:opacity-50"
                      >
                        <Pencil size={13} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(a.id)}
                        disabled={busy}
                        className="flex items-center gap-1.5 rounded-full border border-ink/15 px-3 py-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 size={13} /> Excluir
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
