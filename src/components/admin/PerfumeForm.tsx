"use client";

import { useState, useTransition } from "react";
import { createProduct, updateProduct } from "@/app/admin/produtos/actions";
import {
  CONCENTRATION_LABELS,
  CONCENTRATION_VALUES,
  GENDER_LABELS,
  GENDER_VALUES,
  OLFACTORY_FAMILIES,
} from "@/lib/domain/product-options";
import BaseFields from "./BaseFields";
import {
  baseFromForm,
  cents,
  csv,
  rows,
  str,
  toInt,
  type CategoryOption,
  type PerfumeInitial,
} from "./form-utils";
import { Field, inputClass, Section, SubmitBar } from "./ui";
import VariantRows from "./VariantRows";

// Formulário de perfume (cadastro e edição). Monta o payload a partir do FormData
// e chama as server actions createProduct/updateProduct.
// Usado em ProductForm (novo produto) e EditProductForm (edição).

/**
 * Props: `categories` já filtradas para perfume; `initial` e `productId` só
 * existem ao editar; `onDone` recebe o nome do produto após salvar com sucesso.
 */
export default function PerfumeForm({
  categories,
  initial,
  productId,
  onDone,
}: {
  categories: CategoryOption[];
  initial?: PerfumeInitial; // presente ao editar
  productId?: string; // presente ao editar
  onDone: (name: string) => void;
}) {
  // Erro retornado pela server action, exibido na SubmitBar
  const [error, setError] = useState<string | null>(null);
  // `pending` fica true enquanto a action roda (desabilita o botão)
  const [pending, startTransition] = useTransition();

  // Converte o formulário em payload e envia ao servidor (a validação final é do servidor)
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);

    // Cada campo de variação se repete por bloco; os arrays ficam alinhados pelo índice
    const vid = rows(fd, "v_id");
    const volume = rows(fd, "v_volume");
    const sku = rows(fd, "v_sku");
    const price = rows(fd, "v_price");
    const compare = rows(fd, "v_compare");
    const stock = rows(fd, "v_stock");

    const payload = {
      type: "perfume",
      ...baseFromForm(fd),
      gender: str(fd, "gender"),
      concentration: str(fd, "concentration"),
      olfactoryFamily: str(fd, "olfactoryFamily"),
      // Notas digitadas separadas por vírgula viram listas
      topNotes: csv(str(fd, "topNotes")),
      heartNotes: csv(str(fd, "heartNotes")),
      baseNotes: csv(str(fd, "baseNotes")),
      variants: sku.map((_, i) => ({
        // Sem id = variação nova; com id = atualiza a existente
        id: vid[i] || undefined,
        volumeMl: toInt(volume[i]),
        sku: sku[i],
        // Preços em centavos; "de" vazio vira null (sem desconto)
        price: cents(price[i]) ?? 0,
        compareAtPrice: cents(compare[i]),
        stock: toInt(stock[i]),
      })),
    };

    setError(null);
    startTransition(async () => {
      // Com productId é edição; sem ele, cadastro
      const result = productId
        ? await updateProduct(productId, payload)
        : await createProduct(payload);
      if (result.ok) onDone(payload.name);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Section title="Informações gerais">
        <BaseFields categories={categories} type="perfume" initial={initial} />
      </Section>

      <Section title="Detalhes do perfume">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Gênero">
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

          <Field label="Concentração">
            <select
              name="concentration"
              required
              defaultValue={initial?.concentration ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Selecione
              </option>
              {CONCENTRATION_VALUES.map((v) => (
                <option key={v} value={v}>
                  {CONCENTRATION_LABELS[v]}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Família olfativa" className="sm:col-span-2">
            <select
              name="olfactoryFamily"
              required
              defaultValue={initial?.olfactoryFamily ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Selecione
              </option>
              {OLFACTORY_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Notas de topo" hint="Separe por vírgula">
            <input
              name="topNotes"
              required
              defaultValue={initial?.topNotes.join(", ")}
              placeholder="Bergamota, Limão"
              className={inputClass}
            />
          </Field>
          <Field label="Notas de coração" hint="Separe por vírgula">
            <input
              name="heartNotes"
              required
              defaultValue={initial?.heartNotes.join(", ")}
              placeholder="Lavanda, Gerânio"
              className={inputClass}
            />
          </Field>
          <Field label="Notas de fundo" hint="Separe por vírgula">
            <input
              name="baseNotes"
              required
              defaultValue={initial?.baseNotes.join(", ")}
              placeholder="Âmbar, Baunilha, Cedro"
              className={inputClass}
            />
          </Field>
        </div>
      </Section>

      {/* Volumes vendáveis, cada um com SKU, preço e estoque */}
      <VariantRows kind="perfume" initial={initial?.variants} />

      <SubmitBar
        pending={pending}
        error={error}
        label={productId ? "Salvar alterações" : "Cadastrar produto"}
      />
    </form>
  );
}