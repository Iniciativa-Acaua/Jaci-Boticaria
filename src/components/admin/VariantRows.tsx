"use client";

import { Plus, Trash2, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { COMMON_SIZES, type ProductType } from "@/lib/domain/product-options";
import { reais, suggestSku, type VariantInitial } from "./form-utils";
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
  const [skuHint, setSkuHint] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const skuInput = useRef<HTMLInputElement>(null);

  const p = Number(price);
  const c = Number(compare);
  const off = p > 0 && c > p ? Math.round((1 - p / c) * 100) : 0;
  const invalid = compare !== "" && p > 0 && c <= p;

  // Monta o SKU com o nome e a marca já digitados no formulário + a variação deste bloco
  function generateSku() {
    const card = cardRef.current;
    const form = card?.closest("form");
    if (!card || !form) return;

    const inCard = (selector: string) =>
      (card.querySelector<HTMLInputElement>(selector)?.value ?? "").trim();
    const inForm = (selector: string) =>
      (form.querySelector<HTMLInputElement>(selector)?.value ?? "").trim();

    const name = inForm('input[name="name"]');
    if (name.length < 3) {
      setSkuHint("Preencha o nome do produto acima para gerar o SKU.");
      return;
    }

    const volume = inCard('input[name="v_volume"]');
    const extra =
      kind === "perfume"
        ? volume
          ? [`${volume}ML`]
          : []
        : [inCard('input[name="v_size"]'), inCard('input[name="v_color"]')];
    const taken = [
      ...form.querySelectorAll<HTMLInputElement>('input[name="v_sku"]'),
    ]
      .filter((el) => el !== skuInput.current)
      .map((el) => el.value);

    const sku = suggestSku({
      brand: inForm('input[name="brand"]'),
      name,
      extra,
      taken,
    });
    if (skuInput.current) skuInput.current.value = sku;
    setSkuHint("Gerado automaticamente. Ajuste se quiser.");
  }

  return (
    <div ref={cardRef} className="rounded-xl border border-ink/10 bg-cream/50 p-4">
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
          <Field label="Volume (ml)" required>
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
            <Field label="Tamanho" required>
              <input
                name="v_size"
                list="sizes"
                required
                defaultValue={defaults?.size ?? ""}
                placeholder="M"
                className={inputClass}
              />
            </Field>
            <Field label="Cor" required>
              <input
                name="v_color"
                required
                minLength={2}
                defaultValue={defaults?.color ?? ""}
                placeholder="Preto"
                className={inputClass}
              />
            </Field>
          </>
        )}

        {/* SKU ocupa a linha toda no celular para caber o botão de gerar */}
        <Field
          label="SKU"
          required
          className="col-span-2 sm:col-span-1"
          hint={skuHint ?? undefined}
        >
          <div className="flex items-center gap-1.5">
            <input
              ref={skuInput}
              name="v_sku"
              required
              minLength={2}
              defaultValue={defaults?.sku}
              placeholder="Ex.: NOIR-100ML"
              onChange={() => setSkuHint(null)}
              className={`${inputClass} min-w-0`}
            />
            <button
              type="button"
              onClick={generateSku}
              title="Gerar SKU a partir do nome, da marca e da variação"
              aria-label="Gerar SKU automaticamente"
              className="flex size-[42px] shrink-0 items-center justify-center rounded-xl border border-ink/15 bg-white text-ink/60 transition hover:border-rose hover:text-rose"
            >
              <Wand2 size={16} />
            </button>
          </div>
        </Field>

        <Field label="Preço (R$)" required>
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

        <Field label="Estoque" required className="col-span-2 sm:col-span-1">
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
  step,
}: {
  kind: ProductType;
  initial?: VariantInitial[];
  step?: number;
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
      step={step}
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
