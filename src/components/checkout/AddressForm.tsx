"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";
import { onlyDigits } from "@/lib/domain/card";
import { BR_STATES, formatZip, type AddressDTO } from "@/lib/domain/checkout";

// Formulário de endereço reutilizado no checkout e em /conta/enderecos.
// Preenche rua/bairro/cidade/UF automaticamente pelo CEP (ViaCEP).

export type AddressFormValues = {
  label: string;
  recipient: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
};

export type AddressSubmitResult = { ok: true } | { ok: false; error: string };

const EMPTY: AddressFormValues = {
  label: "",
  recipient: "",
  zipCode: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  isDefault: false,
};

function fromAddress(a: AddressDTO): AddressFormValues {
  return {
    label: a.label ?? "",
    recipient: a.recipient,
    zipCode: formatZip(a.zipCode),
    street: a.street,
    number: a.number,
    complement: a.complement ?? "",
    neighborhood: a.neighborhood,
    city: a.city,
    state: a.state,
    isDefault: a.isDefault,
  };
}

const formatCepInput = (value: string) => {
  const d = onlyDigits(value).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

type ViaCepResponse = {
  erro?: boolean;
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
};

export default function AddressForm({
  initial,
  defaultRecipient = "",
  submitLabel = "Salvar endereço",
  showDefaultOption = true,
  onCancel,
  onSubmit,
}: {
  initial?: AddressDTO | null;
  defaultRecipient?: string;
  submitLabel?: string;
  showDefaultOption?: boolean;
  onCancel?: () => void;
  onSubmit: (values: AddressFormValues) => Promise<AddressSubmitResult>;
}) {
  const [values, setValues] = useState<AddressFormValues>(() =>
    initial ? fromAddress(initial) : { ...EMPTY, recipient: defaultRecipient },
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Resultado da busca de CEP para o último CEP consultado
  const [cepResult, setCepResult] = useState<{
    zip: string;
    status: "notfound" | "done";
  } | null>(null);

  const set = <K extends keyof AddressFormValues>(
    key: K,
    value: AddressFormValues[K],
  ) => setValues((v) => ({ ...v, [key]: value }));

  const zipDigits = onlyDigits(values.zipCode);

  // "loading" enquanto o CEP tem 8 dígitos e a busca ainda não retornou
  const cepStatus: "idle" | "loading" | "notfound" | "done" =
    zipDigits.length === 8
      ? cepResult?.zip === zipDigits
        ? cepResult.status
        : "loading"
      : "idle";

  // Busca o endereço pelo CEP assim que os 8 dígitos são digitados
  useEffect(() => {
    if (zipDigits.length !== 8) return;
    let cancelled = false;

    fetch(`https://viacep.com.br/ws/${zipDigits}/json/`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("cep"))))
      .then((data: ViaCepResponse) => {
        if (cancelled) return;
        if (data.erro) {
          setCepResult({ zip: zipDigits, status: "notfound" });
          return;
        }
        setCepResult({ zip: zipDigits, status: "done" });
        setValues((v) => ({
          ...v,
          street: data.logradouro?.trim() || v.street,
          neighborhood: data.bairro?.trim() || v.neighborhood,
          city: data.localidade?.trim() || v.city,
          state: data.uf?.toUpperCase() || v.state,
        }));
      })
      .catch(() => {
        if (!cancelled) setCepResult({ zip: zipDigits, status: "notfound" });
      });

    return () => {
      cancelled = true;
    };
  }, [zipDigits]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await onSubmit(values);
    setPending(false);
    if (!res.ok) setError(res.error);
  }

  const cepHint =
    cepStatus === "loading"
      ? "Buscando endereço..."
      : cepStatus === "notfound"
        ? "Não encontramos o CEP — preencha manualmente."
        : cepStatus === "done"
          ? "Endereço preenchido pelo CEP."
          : "8 dígitos";

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-6">
        <Field label="Quem recebe" className="sm:col-span-4">
          <input
            className={inputClass}
            value={values.recipient}
            onChange={(e) => set("recipient", e.target.value)}
            placeholder="Nome completo"
            autoComplete="name"
            maxLength={80}
          />
        </Field>
        <Field label="Apelido (opcional)" className="sm:col-span-2">
          <input
            className={inputClass}
            value={values.label}
            onChange={(e) => set("label", e.target.value)}
            placeholder="Casa, Trabalho..."
            maxLength={30}
          />
        </Field>

        <Field label="CEP" className="sm:col-span-2" hint={cepHint}>
          <input
            className={inputClass}
            value={values.zipCode}
            onChange={(e) => set("zipCode", formatCepInput(e.target.value))}
            placeholder="00000-000"
            inputMode="numeric"
            autoComplete="postal-code"
          />
        </Field>
        <Field label="Rua" className="sm:col-span-4">
          <input
            className={inputClass}
            value={values.street}
            onChange={(e) => set("street", e.target.value)}
            placeholder="Rua, avenida..."
            autoComplete="address-line1"
            maxLength={120}
          />
        </Field>

        <Field label="Número" className="sm:col-span-2">
          <input
            className={inputClass}
            value={values.number}
            onChange={(e) => set("number", e.target.value)}
            placeholder="123"
            maxLength={10}
          />
        </Field>
        <Field label="Complemento (opcional)" className="sm:col-span-4">
          <input
            className={inputClass}
            value={values.complement}
            onChange={(e) => set("complement", e.target.value)}
            placeholder="Apto, bloco, referência..."
            autoComplete="address-line2"
            maxLength={60}
          />
        </Field>

        <Field label="Bairro" className="sm:col-span-2">
          <input
            className={inputClass}
            value={values.neighborhood}
            onChange={(e) => set("neighborhood", e.target.value)}
            maxLength={80}
          />
        </Field>
        <Field label="Cidade" className="sm:col-span-2">
          <input
            className={inputClass}
            value={values.city}
            onChange={(e) => set("city", e.target.value)}
            autoComplete="address-level2"
            maxLength={80}
          />
        </Field>
        <Field label="UF" className="sm:col-span-2">
          <select
            className={inputClass}
            value={values.state}
            onChange={(e) => set("state", e.target.value)}
            autoComplete="address-level1"
          >
            <option value="">Selecione</option>
            {BR_STATES.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {showDefaultOption && (
        <label className="flex items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={values.isDefault}
            onChange={(e) => set("isDefault", e.target.checked)}
            className="size-4 accent-rose"
          />
          Usar como endereço padrão
        </label>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-ink/20 px-5 py-2.5 text-sm transition hover:border-ink/40"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={pending}
          className="flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending && <Loader2 size={15} className="animate-spin" />}
          {pending ? "Salvando..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
