"use client";

import { Loader2, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCategory } from "@/app/admin/categorias/actions";
import type { ProductType } from "@/lib/domain/product-options";
import type { CategoryOption } from "./form-utils";
import { inputClass } from "./ui";

// Select de categoria do formulário de produto, com atalho para criar uma
// categoria nova na hora (sem sair do cadastro). A nova categoria é criada
// com o mesmo tipo do produto e já fica selecionada.
export default function CategoryPicker({
  categories,
  type,
  defaultValue,
}: {
  categories: CategoryOption[];
  type: ProductType;
  defaultValue?: string;
}) {
  const router = useRouter();
  const [extra, setExtra] = useState<CategoryOption[]>([]);
  const [value, setValue] = useState(defaultValue ?? "");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Junta as categorias do servidor com as criadas aqui (sem duplicar após o refresh)
  const options = [
    ...categories,
    ...extra.filter((e) => !categories.some((c) => c.id === e.id)),
  ];

  function create() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Informe o nome da categoria");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await createCategory({ name: trimmed, type });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const created = result.category;
      setExtra((prev) => [
        ...prev,
        { id: created.id, name: created.name, type: created.type },
      ]);
      setValue(created.id);
      setName("");
      setAdding(false);
      router.refresh();
    });
  }

  return (
    <div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">
          Categoria
          <span aria-hidden="true" className="ml-0.5 text-rose">
            *
          </span>
        </span>
        <select
          name="categoryId"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={inputClass}
        >
          <option value="" disabled>
            Selecione
          </option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      {!adding ? (
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setError(null);
          }}
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-rose transition hover:underline"
        >
          <Plus size={14} /> Nova categoria
        </button>
      ) : (
        <div className="mt-2 rounded-xl border border-ink/10 bg-cream/60 p-2.5">
          {error && (
            <p role="alert" className="mb-2 text-xs text-red-600">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                // Enter aqui cria a categoria, sem enviar o formulário do produto
                if (e.key === "Enter") {
                  e.preventDefault();
                  create();
                }
              }}
              placeholder='Ex.: "Body Splash"'
              aria-label="Nome da nova categoria"
              maxLength={40}
              className={`${inputClass} w-full min-w-0 bg-white sm:flex-1 sm:basis-40`}
            />
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                type="button"
                disabled={pending}
                onClick={create}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:flex-none"
              >
                {pending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Plus size={14} />
                )}
                Criar
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setAdding(false);
                  setName("");
                  setError(null);
                }}
                aria-label="Cancelar nova categoria"
                className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white text-ink/60 transition hover:border-rose hover:text-rose disabled:opacity-60"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-ink/50">
            A categoria é criada para{" "}
            {type === "perfume" ? "perfumes" : "roupas"} e já fica selecionada
            aqui.
          </p>
        </div>
      )}
    </div>
  );
}
