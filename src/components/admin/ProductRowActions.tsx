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

// Botões de ação de cada linha da tabela de produtos (editar, destaque, ativar/desativar, excluir).
// Usado em ProductsTable; as mudanças são feitas por server actions.

// Classe base dos botões redondos de ícone
const btn =
  "flex size-9 items-center justify-center rounded-full transition hover:bg-blush disabled:opacity-40";

/** Props: dados do produto da linha; `isActive`/`isFeatured` definem o estado dos botões. */
export default function ProductRowActions({
  id,
  name,
  isActive,
  isFeatured,
}: {
  id: string;
  name: string;
  isActive: boolean;
  isFeatured: boolean;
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

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center">
        <Link
          href={`/admin/produtos/${id}/editar`}
          aria-label={`Editar ${name}`}
          title="Editar"
          className={btn}
        >
          <Pencil size={16} />
        </Link>

        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => toggleProductFeatured(id))}
          aria-label={isFeatured ? "Tirar dos destaques" : "Colocar nos destaques"}
          aria-pressed={isFeatured}
          title={isFeatured ? "Tirar dos destaques" : "Colocar nos destaques"}
          className={`${btn} ${isFeatured ? "text-amber-500" : "text-ink/50"}`}
        >
          <Star size={16} fill={isFeatured ? "currentColor" : "none"} />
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
          {isActive ? <Eye size={16} /> : <EyeOff size={16} />}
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
          <Trash2 size={16} />
        </button>
      </div>

      {error && (
        <p role="alert" className="max-w-56 text-right text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}