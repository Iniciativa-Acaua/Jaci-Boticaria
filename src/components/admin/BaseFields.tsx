import ImagesField from "./ImagesField";
import type { BaseInitial, CategoryOption } from "./form-utils";
import { Field, inputClass } from "./ui";

// Campos comuns a todo produto (nome, marca, categoria, descrição, imagens, selo, destaque).
// Usado em PerfumeForm e ClothingForm; os nomes dos inputs são lidos por baseFromForm.

/**
 * Props: `categories` alimenta o select; `initial` preenche os valores
 * ao editar (vazio no cadastro).
 */
export default function BaseFields({
  categories,
  initial,
}: {
  categories: CategoryOption[];
  initial?: BaseInitial;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Nome do produto" className="sm:col-span-2">
        <input
          name="name"
          required
          defaultValue={initial?.name}
          className={inputClass}
        />
      </Field>

      <Field label="Marca">
        <input
          name="brand"
          required
          defaultValue={initial?.brand}
          className={inputClass}
        />
      </Field>

      <Field label="Categoria">
        <select
          name="categoryId"
          required
          defaultValue={initial?.categoryId ?? ""}
          className={inputClass}
        >
          <option value="" disabled>
            Selecione
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Descrição" className="sm:col-span-2">
        <textarea
          name="description"
          required
          rows={4}
          defaultValue={initial?.description}
          className={inputClass}
        />
      </Field>

      <ImagesField defaultUrls={initial?.imageUrls} />

      <Field label="Selo (opcional)" hint='Ex.: "Mais vendido"'>
        <input
          name="badge"
          defaultValue={initial?.badge ?? ""}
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