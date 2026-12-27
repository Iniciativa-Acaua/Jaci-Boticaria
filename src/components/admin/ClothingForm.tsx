"use client";

import { useState, useTransition } from "react";
import { createProduct, updateProduct } from "@/app/admin/produtos/actions";
import { FITS, GENDER_LABELS, GENDER_VALUES } from "@/lib/domain/product-options";
import BaseFields from "./BaseFields";
import {
  baseFromForm,
  cents,
  rows,
  str,
  toInt,
  type CategoryOption,
  type ClothingInitial,
  type SavedProduct,
} from "./form-utils";
import { Field, inputClass, Section, SubmitBar } from "./ui";
import VariantRows from "./VariantRows";

export default function ClothingForm({
  categories,
  initial,
  productId,
  onDone,
  onDraft,
}: {
  categories: CategoryOption[];
  initial?: ClothingInitial; // presente ao editar
  productId?: string; // presente ao editar
  onDone: (saved: SavedProduct) => void;
  onDraft?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    const vid = rows(fd, "v_id");
    const size = rows(fd, "v_size");
    const color = rows(fd, "v_color");
    const sku = rows(fd, "v_sku");
    const price = rows(fd, "v_price");
    const compare = rows(fd, "v_compare");
    const stock = rows(fd, "v_stock");

    const payload = {
      type: "roupa",
      ...baseFromForm(fd),
      gender: str(fd, "gender"),
      material: str(fd, "material"),
      fit: str(fd, "fit"),
      careInstructions: str(fd, "careInstructions") || undefined,
      variants: sku.map((_, i) => ({
        id: vid[i] || undefined,
        size: size[i],
        color: color[i],
        sku: sku[i],
        price: cents(price[i]) ?? 0,
        compareAtPrice: cents(compare[i]),
        stock: toInt(stock[i]),
      })),
    };

    setError(null);
    startTransition(async () => {
      const result = productId
        ? await updateProduct(productId, payload)
        : await createProduct(payload);
      if (result.ok) {
        onDone({ id: result.id, slug: result.slug, name: payload.name });
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      data-kind="roupa"
      onInput={onDraft}
      onChange={onDraft}
      onClick={onDraft}
      className="space-y-6"
    >
      <Section step={2} title="Informações gerais">
        <BaseFields categories={categories} type="roupa" initial={initial} />
      </Section>

      <Section step={3} title="Detalhes da roupa">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Público" required>
            <select
              name="gender"
              required
              defaultValue={initial?.gender ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Selecione
              </option>
              {GENDER_VALUES.map((v) => (
                <option key={v} value={v}>
                  {GENDER_LABELS[v]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Modelagem" required>
            <select
              name="fit"
              required
              defaultValue={initial?.fit ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Selecione
              </option>
              {FITS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Material / composição"
            required
            className="sm:col-span-2"
          >
            <input
              name="material"
              required
              minLength={2}
              defaultValue={initial?.material}
              placeholder="100% algodão"
              className={inputClass}
            />
          </Field>

          <Field
            label="Cuidados com a lavagem (opcional)"
            className="sm:col-span-2"
          >
            <input
              name="careInstructions"
              defaultValue={initial?.careInstructions ?? ""}
              placeholder="Lavar à mão, não usar alvejante"
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      <VariantRows kind="roupa" initial={initial?.variants} step={4} />

      <SubmitBar
        pending={pending}
        error={error}
        label={productId ? "Salvar alterações" : "Cadastrar produto"}
      />
    </form>
  );
}