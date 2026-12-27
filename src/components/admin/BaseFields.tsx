import type { ProductType } from "@/lib/domain/product-options";
import CategoryPicker from "./CategoryPicker";
import ImagesField from "./ImagesField";
import type { BaseInitial, CategoryOption } from "./form-utils";
import { Field, inputClass } from "./ui";

// Campos comuns a todo produto (nome, marca, categoria, descrição, imagens, selo, destaque).
// Usado em PerfumeForm e ClothingForm; os nomes dos inputs são lidos por baseFromForm.

/**
 * Props: `categories` alimenta o select; `initial` preenche os valores
 * ao editar (vazio no cadastro); `type` define o tipo das categorias
 * criadas pelo atalho "Nova categoria".
 */
export default function BaseFields({
  categories,
  type,
  initial,
}: {
  categories: CategoryOption[];
  type: ProductType;
  initial?: BaseInitial;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nome do produto" required className="sm:col-span-2">
        <input
          name="name"
          required
          minLength={3}
          defaultValue={initial?.name}
          placeholder="Ex.: Eau de Parfum Noir 100ml"
          className={inputClass}
        />
      </Field>

      <Field label="Marca" required>
        <input
          name="brand"
          required
          minLength={2}
          defaultValue={initial?.brand}
          placeholder="Ex.: Essência Paris"
          className={inputClass}
        />
      </Field>

      <CategoryPicker
        categories={categories}
        type={type}
        defaultValue={initial?.categoryId}
      />

      <Field
        label="Descrição"
        required
        className="sm:col-span-2"
        hint="Aparece na página do produto. Mínimo de 10 caracteres."
      >
        <textarea
          name="description"
          required
          minLength={10}
          rows={4}
          defaultValue={initial?.description}
          placeholder="Conte o que torna esse produto especial: notas, tecido, caimento, ocasião de uso…"
          className={inputClass}
        />
      </Field>

      <ImagesField defaultUrls={initial?.imageUrls} />

      <Field label="Selo (opcional)">
        <input
          name="badge"
          defaultValue={initial?.badge ?? ""}
          placeholder='Ex.: "Mais vendido"'
          className={inputClass}
        />
      </Field>

      {/* Checkbox: só chega no FormData quando marcado (valor "on") */}
      <label className="flex items-center gap-2 self-center text-sm">
        <input
          type="checkbox"
          name="isFeatured"
          defaultChecked={initial?.isFeatured}
          className="size-4 accent-rose"
        />
        Mostrar em &ldquo;Destaques da Semana&rdquo;
      </label>
    </div>
  );
}