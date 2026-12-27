"use client";

import { Eye, EyeOff, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import {
  deleteProduct,
  toggleProductActive,
  toggleProductFeatured,
  type ActionResult,
} from "@/app/admin/produtos/actions";

// Botões de ação de cada produto (editar, destaque, ativar/desativar, excluir).
// Usado em ProductsTable na tabela (computador) e nos cartões (celular);
// as mudanças são feitas por server actions.

/** Props: dados do produto; `variant="card"` usa botões maiores com rótulo "Editar". */
export default function ProductRowActions({
  id,
  name,
  isActive,
  isFeatured,
  variant = "table",
}: {
  id: string;
  name: string;
  isActive: boolean;
  isFeatured: boolean;
  variant?: "table" | "card";
}) {
  // `pending` desabilita os botões enquanto uma action roda
  const [pending, startTransition] = useTransition();
  // Mensagem de erro da última action
  const [error, setError] = useState<string | null>(null);

  // Executa uma server action e guarda o erro, se houver
  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  const card = variant === "card";

  // Classe base dos botões redondos de ícone (maiores no cartão, para o toque)
  const btn = `flex ${
    card ? "size-10" : "size-9"
  } items-center justify-center rounded-full transition hover:bg-blush disabled:opacity-40`;
  const iconSize = card ? 18 : 16;

  const buttons = (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => toggleProductFeatured(id))}
        aria-label={isFeatured ? "Tirar dos destaques" : "Colocar nos destaques"}
        aria-pressed={isFeatured}
        title={isFeatured ? "Tirar dos destaques" : "Colocar nos destaques"}
        className={`${btn} ${isFeatured ? "text-amber-500" : "text-ink/50"}`}
      >
        <Star size={iconSize} fill={isFeatured ? "currentColor" : "none"} />
      </button>

      {/* Produto inativo some da loja, mas continua no admin */}
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => toggleProductActive(id))}
        aria-label={isActive ? "Desativar produto" : "Ativar produto"}
        title={isActive ? "Desativar (some da loja)" : "Ativar (volta para a loja)"}
        className={`${btn} text-ink/50`}
      >
        {isActive ? <Eye size={iconSize} /> : <EyeOff size={iconSize} />}
      </button>

      <button
        type="button"
        disabled={pending}
        onClick={() => {
          // Confirma antes de excluir (a ação é irreversível)
          if (
            window.confirm(
              `Excluir "${name}" de vez? Essa ação não pode ser desfeita.`,
            )
          ) {
            run(() => deleteProduct(id));
          }
        }}
        aria-label={`Excluir ${name}`}
        title="Excluir"
        className={`${btn} text-red-500 hover:bg-red-50`}
      >
        <Trash2 size={iconSize} />
      </button>
    </>
  );

  if (card) {
    return (
      <div>
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/produtos/${id}/editar`}
            className="flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-medium text-white transition hover:bg-rose active:bg-rose"
          >
            <Pencil size={14} /> Editar
          </Link>
          <div className="ml-auto flex items-center gap-0.5">{buttons}</div>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center">
        <Link
          href={`/admin/produtos/${id}/editar`}
          aria-label={`Editar ${name}`}
          title="Editar"
          className={btn}
        >
          <Pencil size={iconSize} />
        </Link>
        {buttons}
      </div>

      {error && (
        <p role="alert" className="max-w-56 text-right text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
