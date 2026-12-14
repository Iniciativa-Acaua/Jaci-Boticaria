"use client";

import { CheckCircle2, FlaskRound, Shirt } from "lucide-react";
import { useState } from "react";
import type { ProductType } from "@/lib/domain/product-options";
import type { CategoryOption } from "./form-utils";
import PerfumeForm from "./PerfumeForm";
import ClothingForm from "./ClothingForm";

const TYPE_OPTIONS = [
  {
    value: "perfume",
    label: "Perfume",
    hint: "Volume, concentração e notas olfativas",
    Icon: FlaskRound,
  },
  {
    value: "roupa",
    label: "Roupa",
    hint: "Tamanho, cor, material e modelagem",
    Icon: Shirt,
  },
] as const;

export default function ProductForm({
  categories,
}: {
  categories: CategoryOption[];
}) {
  const [type, setType] = useState<ProductType | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  function handleCreated(name: string) {
    setCreated(name);
    setType(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="mt-8 space-y-8">
      {created && (
        <p
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800"
        >
          <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
          <span>
            <strong className="font-medium">&ldquo;{created}&rdquo;</strong>{" "}
            foi cadastrado. Escolha um tipo abaixo para cadastrar outro
            produto.
          </span>
        </p>
      )}

      <fieldset>
        <legend className="mb-3 text-sm font-medium">
          Que tipo de produto você vai cadastrar?
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          {TYPE_OPTIONS.map(({ value, label, hint, Icon }) => {
            const selected = type === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setType(value);
                  setCreated(null);
                }}
                className={`relative flex items-center gap-4 rounded-2xl border-2 p-5 text-left transition ${
                  selected
                    ? "border-rose bg-white shadow-md shadow-rose/10"
                    : "border-transparent bg-white shadow-sm hover:border-rose/40"
                }`}
              >
                <span
                  className={`flex size-14 shrink-0 items-center justify-center rounded-xl transition ${
                    selected ? "bg-rose text-white" : "bg-blush text-rose"
                  }`}
                >
                  <Icon size={28} strokeWidth={1.4} />
                </span>

                <span>
                  <span className="block text-lg font-medium">{label}</span>
                  <span className="block text-sm text-ink/60">{hint}</span>
                </span>

                {selected && (
                  <CheckCircle2
                    size={20}
                    className="absolute right-4 top-4 text-rose"
                  />
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {type === null && (
        <p className="rounded-2xl border border-dashed border-ink/15 px-5 py-10 text-center text-sm text-ink/50">
          Selecione um tipo para ver o formulário.
        </p>
      )}

      {type === "perfume" && (
        <PerfumeForm
          categories={categories.filter((c) => c.type === "perfume")}
          onCreated={handleCreated}
        />
      )}
      {type === "roupa" && (
        <ClothingForm
          categories={categories.filter((c) => c.type === "roupa")}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}