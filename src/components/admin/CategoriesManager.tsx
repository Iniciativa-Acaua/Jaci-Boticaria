"use client";

import {
  Check,
  CheckCircle2,
  FlaskRound,
  Loader2,
  Pencil,
  Plus,
  Shirt,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/app/admin/categorias/actions";
import type { ProductType } from "@/lib/domain/product-options";
import type { AdminCategoryRow } from "@/lib/queries/admin";
import { inputClass } from "./ui";

// Gestão de categorias (/admin/categorias): criar, renomear e excluir.
// Categorias com produtos não podem ser excluídas; o slug (link da loja) nunca muda.

const iconBtn =
  "flex size-9 items-center justify-center rounded-full text-ink/50 transition hover:bg-blush disabled:opacity-40";

type Notice = (message: string) => void;

function CreateCategoryForm({ onNotice }: { onNotice: Notice }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState<ProductType>("perfume");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = name.trim();
    if (value.length < 2) {
      setError("Informe o nome da categoria");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await createCategory({ name: value, type });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onNotice(`Categoria "${result.category.name}" criada.`);
      setName("");
      router.refresh();
    });
  }

  const typeOptions = [
    { value: "perfume" as const, label: "Perfume", Icon: FlaskRound },
    { value: "roupa" as const, label: "Roupa", Icon: Shirt },
  ];

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 className="font-serif text-xl">Nova categoria</h2>
      <p className="mt-0.5 text-sm text-ink/60">
        Ela já fica disponível para escolher no cadastro de produtos.
      </p>

      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder='Ex.: "Body Splash"'
          aria-label="Nome da nova categoria"
          maxLength={40}
          required
          className={`${inputClass} min-w-0 flex-1 bg-white`}
        />

        <div
          role="group"
          aria-label="Tipo da categoria"
          className="grid grid-cols-2 gap-1 rounded-full border border-ink/10 bg-cream/50 p-1 sm:w-56 sm:shrink-0"
        >
          {typeOptions.map(({ value, label, Icon }) => {
            const selected = type === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => setType(value)}
                className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  selected
                    ? "bg-ink text-white shadow-sm"
                    : "text-ink/60 hover:text-ink"
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose active:bg-rose disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Plus size={15} />
          )}
          Adicionar
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}

function CategoryRow({
  category,
  onNotice,
}: {
  category: AdminCategoryRow;
  onNotice: Notice;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function startEdit() {
    setName(category.name);
    setError(null);
    setEditing(true);
  }

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = name.trim();
    if (value.length < 2) {
      setError("Informe o nome da categoria");
      return;
    }
    if (value === category.name) {
      setError(null);
      setEditing(false);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await updateCategory(category.id, {
        name: value,
        type: category.type,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
      onNotice(`Categoria renomeada para "${value}".`);
      router.refresh();
    });
  }

  function remove() {
    setError(null);
    if (category.productCount > 0) {
      setError(
        `Essa categoria tem ${category.productCount} ${
          category.productCount === 1 ? "produto" : "produtos"
        }. Mova ${category.productCount === 1 ? "o produto" : "os produtos"} para outra categoria antes de excluir.`,
      );
      return;
    }
    if (!window.confirm(`Excluir a categoria "${category.name}"?`)) return;
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onNotice(`Categoria "${category.name}" excluída.`);
      router.refresh();
    });
  }

  if (editing) {
    return (
      <li className="px-4 py-3 sm:px-5">
        <form onSubmit={save} className="flex flex-wrap items-center gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={`Novo nome de ${category.name}`}
            maxLength={40}
            required
            autoFocus
            className={`${inputClass} min-w-0 flex-1 basis-full bg-white sm:basis-48`}
          />
          <button
            type="submit"
            disabled={pending}
            className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-medium text-white transition hover:bg-rose disabled:opacity-60"
          >
            {pending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Check size={14} />
            )}
            Salvar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setEditing(false);
              setError(null);
            }}
            className="flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-xs transition hover:border-rose hover:text-rose disabled:opacity-60"
          >
            <X size={14} /> Cancelar
          </button>
          {error && (
            <p role="alert" className="basis-full text-xs text-red-600">
              {error}
            </p>
          )}
        </form>
      </li>
    );
  }

  return (
    <li className="px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-40">
          <p className="font-medium break-words">{category.name}</p>
          <p className="mt-0.5 text-xs break-words text-ink/50">
            {category.productCount === 0
              ? "Sem produtos ainda"
              : `${category.productCount} ${
                  category.productCount === 1 ? "produto" : "produtos"
                }`}
            <span className="text-ink/35"> · </span>
            loja: /catalogo?categoria={category.slug}
          </p>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={pending}
            onClick={startEdit}
            aria-label={`Renomear ${category.name}`}
            title="Renomear"
            className={iconBtn}
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={remove}
            aria-label={`Excluir ${category.name}`}
            title={
              category.productCount > 0
                ? "Só dá para excluir depois de mover os produtos"
                : "Excluir"
            }
            className={`${iconBtn} text-red-500 hover:bg-red-50`}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}

export default function CategoriesManager({
  categories,
}: {
  categories: AdminCategoryRow[];
}) {
  const [notice, setNotice] = useState<string | null>(null);

  const groups = [
    {
      type: "perfume" as const,
      title: "Perfumes",
      Icon: FlaskRound,
      hint: "Aparecem no cadastro de perfumes e nos filtros de perfume da loja.",
    },
    {
      type: "roupa" as const,
      title: "Roupas",
      Icon: Shirt,
      hint: "Aparecem no cadastro de roupas e nos filtros de roupa da loja.",
    },
  ];

  return (
    <div className="space-y-6">
      {notice && (
        <p
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800"
        >
          <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </p>
      )}

      <CreateCategoryForm onNotice={setNotice} />

      {groups.map(({ type, title, Icon, hint }) => {
        const list = categories.filter((c) => c.type === type);
        return (
          <section
            key={type}
            className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm"
          >
            <header className="flex items-center gap-3 border-b border-ink/10 px-5 py-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blush text-rose">
                <Icon size={20} strokeWidth={1.5} />
              </span>
              <div className="min-w-0">
                <h2 className="font-serif text-xl">{title}</h2>
                <p className="text-xs text-ink/55">
                  {list.length} {list.length === 1 ? "categoria" : "categorias"}{" "}
                  · {hint}
                </p>
              </div>
            </header>

            {list.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-ink/50">
                Nenhuma categoria de {type === "perfume" ? "perfume" : "roupa"}{" "}
                ainda. Crie uma no formulário acima.
              </p>
            ) : (
              <ul className="divide-y divide-ink/10">
                {list.map((c) => (
                  <CategoryRow
                    key={c.id}
                    category={c}
                    onNotice={setNotice}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
