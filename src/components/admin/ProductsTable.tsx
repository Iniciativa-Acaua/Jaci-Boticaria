import { FlaskRound, Shirt } from "lucide-react";
import Link from "next/link";
import type { AdminProductRow } from "@/lib/queries/admin";
import { formatPrice } from "@/lib/utils/format";
import ProductRowActions from "./ProductRowActions";

// Tabela de produtos do admin (lista em /admin/produtos), com preço, estoque, status e ações.

// Miniatura do produto; sem imagem, mostra um ícone conforme o tipo
function Thumb({ row }: { row: AdminProductRow }) {
  const Icon = row.type === "roupa" ? Shirt : FlaskRound;
  return (
    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blush">
      {row.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.image} alt="" className="size-full object-cover" />
      ) : (
        <Icon size={20} strokeWidth={1.2} className="text-rose/60" />
      )}
    </div>
  );
}

/** Props: `items` são as linhas já agregadas por produto (menor preço, estoque total, nº de variações). */
export default function ProductsTable({ items }: { items: AdminProductRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-ink/10">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-ink/10 bg-blush/50 text-xs uppercase tracking-wider text-ink/55">
          <tr>
            <th className="px-4 py-3 font-medium">Produto</th>
            <th className="px-4 py-3 font-medium">Categoria</th>
            <th className="px-4 py-3 font-medium">Preço</th>
            <th className="px-4 py-3 font-medium">Estoque</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 text-right font-medium">Ações</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-ink/10">
          {items.map((row) => (
            // Linhas de produtos inativos ficam com fundo levemente acinzentado
            <tr key={row.id} className={row.isActive ? "" : "bg-ink/[0.03]"}>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Thumb row={row} />
                  <div className="min-w-0">
                    <Link
                      href={`/admin/produtos/${row.id}/editar`}
                      className="block truncate font-medium hover:text-rose"
                    >
                      {row.name}
                    </Link>
                    <p className="truncate text-xs text-ink/55">
                      {row.brand} ·{" "}
                      {row.type === "perfume" ? "Perfume" : "Roupa"}
                    </p>
                  </div>
                </div>
              </td>

              <td className="px-4 py-3 text-ink/75">{row.categoryName}</td>

              <td className="px-4 py-3">
                {row.minPrice === null ? (
                  "—"
                ) : (
                  <>
                    {row.variantCount > 1 && (
                      <span className="mr-1 text-xs text-ink/50">a partir de</span>
                    )}
                    <span className="font-medium">{formatPrice(row.minPrice)}</span>
                  </>
                )}
              </td>

              <td className="px-4 py-3">
                <span
                  className={
                    row.totalStock === 0 ? "font-medium text-red-600" : ""
                  }
                >
                  {row.totalStock === 0 ? "Esgotado" : row.totalStock}
                </span>
                <p className="text-xs text-ink/50">
                  {row.variantCount}{" "}
                  {row.variantCount === 1 ? "opção" : "opções"}
                </p>
              </td>

              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    row.isActive
                      ? "bg-green-50 text-green-700"
                      : "bg-ink/10 text-ink/60"
                  }`}
                >
                  {row.isActive ? "Ativo" : "Inativo"}
                </span>
              </td>

              <td className="px-4 py-3">
                <ProductRowActions
                  id={row.id}
                  name={row.name}
                  isActive={row.isActive}
                  isFeatured={row.isFeatured}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}