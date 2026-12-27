"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { COMMON_SIZES, type ProductType } from "@/lib/domain/product-options";
import { reais, type VariantInitial } from "./form-utils";
import { Field, inputClass, Section } from "./ui";

function VariantCard({
  kind,
  index,
  defaults,
  canRemove,
  onRemove,
}: {
  kind: ProductType;
  index: number;
  defaults?: VariantInitial;
  canRemove: boolean;
  onRemove: () => void;
}) {
  const [price, setPrice] = useState(reais(defaults?.price ?? null));
  const [compare, setCompare] = useState(reais(defaults?.compareAtPrice ?? null));

  const p = Number(price);
  const c = Number(compare);
  const off = p > 0 && c > p ? Math.round((1 - p / c) * 100) : 0;
  const invalid = compare !== "" && p > 0 && c <= p;

  return (
    <div className="rounded-xl border border-ink/10 bg-cream/50 p-4">
      {/* Vazio em variações novas; o servidor usa para saber o que atualizar */}
      <input type="hidden" name="v_id" defaultValue={defaults?.id ?? ""} />

      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-medium text-ink/70">
          {kind === "perfume" ? "Volume" : "Variação"} {index + 1}
        </span>

        <div className="flex items-center gap-3">
          {off > 0 && (
            <span className="rounded-full bg-rose/15 px-2.5 py-0.5 text-xs font-semibold text-rose">
              {off}% OFF
            </span>
          )}
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label="Remover variação"
              className="flex size-8 items-center justify-center rounded-full text-ink/45 transition hover:bg-white hover:text-red-600"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {kind === "perfume" ? (
          <Field label="Volume (ml)">
            <input
              name="v_volume"
              type="number"
              min={1}
              required
              defaultValue={defaults?.volumeMl ?? undefined}
              placeholder="100"
              className={inputClass}
            />
          </Field>
        ) : (
          <>
            <Field label="Tamanho">
              <input
                name="v_size"
                list="sizes"
                required
                defaultValue={defaults?.size ?? ""}
                placeholder="M"
                className={inputClass}
              />
            </Field>
            <Field label="Cor">
              <input
                name="v_color"
                required
                defaultValue={defaults?.color ?? ""}
                placeholder="Preto"
                className={inputClass}
              />
            </Field>
          </>
        )}

        <Field
          label="SKU"
          className={kind === "roupa" ? "col-span-2 sm:col-span-1" : undefined}
        >
          <input
            name="v_sku"
            required
            defaultValue={defaults?.sku}
            className={inputClass}
          />
        </Field>

        <Field label="Preço (R$)">
          <input
            name="v_price"
            type="number"
            step="0.01"
            min="0.01"
            required
            defaultValue={reais(defaults?.price ?? null)}
            onChange={(e) => setPrice(e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field
          label='Preço "de" (R$)'
          hint={
            invalid
              ? "Precisa ser maior que o preço de venda"
              : "Opcional. Gera o selo de desconto."
          }
        >
          <input
            name="v_compare"
            type="number"
            step="0.01"
            min="0.01"
            defaultValue={reais(defaults?.compareAtPrice ?? null)}
            onChange={(e) => setCompare(e.target.value)}
            className={`${inputClass} ${
              invalid ? "border-red-400 focus:border-red-500 focus:ring-red-200" : ""
            }`}
          />
        </Field>

        <Field label="Estoque" className="col-span-2 sm:col-span-1">
          <input
            name="v_stock"
            type="number"
            min={0}
            required
            defaultValue={defaults?.stock ?? 0}
            className={inputClass}
          />
        </Field>
      </div>
    </div>
  );
}

export default function VariantRows({
  kind,
  initial,
}: {
  kind: ProductType;
  initial?: VariantInitial[];
}) {
  const [items, setItems] = useState<{ key: number; defaults?: VariantInitial }[]>(
    () =>
      initial?.length
        ? initial.map((defaults, key) => ({ key, defaults }))
        : [{ key: 0 }],
  );
  const nextKey = useRef(initial?.length || 1);

  const add = () => setItems((prev) => [...prev, { key: nextKey.current++ }]);
  const remove = (key: number) =>
    setItems((prev) => prev.filter((i) => i.key !== key));

  return (
    <Section
      title={kind === "perfume" ? "Volumes disponíveis" : "Tamanhos e cores"}
      description={
        initial
          ? "Opções que já foram vendidas não podem ser removidas: zere o estoque delas."
          : "Cada bloco é uma opção vendável, com preço e estoque próprios."
      }
    >
      {kind === "roupa" && (
        <datalist id="sizes">
          {COMMON_SIZES.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}

      {items.map((item, i) => (
        <VariantCard
          key={item.key}
          kind={kind}
          index={i}
          defaults={item.defaults}
          canRemove={items.length > 1}
          onRemove={() => remove(item.key)}
        />
      ))}

      <button
        type="button"
        onClick={add}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink/15 py-3 text-sm text-ink/70 transition hover:border-rose hover:text-rose"
      >
        <Plus size={16} /> Adicionar {kind === "perfume" ? "volume" : "variação"}
      </button>
    </Section>
  );
}