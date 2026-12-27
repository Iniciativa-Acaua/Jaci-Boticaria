import { FlaskRound, Shirt } from "lucide-react";
import Link from "next/link";
import type { AdminProductRow } from "@/lib/queries/admin";
import { formatPrice } from "@/lib/utils/format";
import ProductRowActions from "./ProductRowActions";

// Lista de produtos do admin (/admin/produtos): tabela no computador e cartões
// no celular, para nada depender de rolagem lateral.

// Miniatura do produto; sem imagem, mostra um ícone conforme o tipo
function Thumb({
  row,
  large = false,
}: {
  row: AdminProductRow;
  large?: boolean;
}) {
  const Icon = row.type === "roupa" ? Shirt : FlaskRound;
  return (
    <div
      className={`flex ${
        large ? "size-16" : "size-12"
      } shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blush`}
    >
      {row.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={row.image} alt="" className="size-full object-cover" />
      ) : (
        <Icon
          size={large ? 26 : 20}
          strokeWidth={1.2}
          className="text-rose/60"
        />
      )}
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
        active ? "bg-green-50 text-green-700" : "bg-ink/10 text-ink/60"
      }`}
    >
      {active ? "Ativo" : "Inativo"}
    </span>
  );
}

function Price({ row }: { row: AdminProductRow }) {
  if (row.minPrice === null) return <>—</>;
  return (
    <>
      {row.variantCount > 1 && (
        <span className="mr-1 text-xs text-ink/50">a partir de</span>
      )}
      <span className="font-medium">{formatPrice(row.minPrice)}</span>
    </>
  );
}

/** Props: `items` são as linhas já agregadas por produto (menor preço, estoque total, nº de variações). */
export default function ProductsTable({ items }: { items: AdminProductRow[] }) {
  return (
    <>
      {/* Celular: um cartão por produto */}
      <ul className="space-y-3 md:hidden">
        {items.map((row) => (
          <li
            key={row.id}
            className={`rounded-2xl p-4 shadow-sm ring-1 ring-ink/10 ${
              row.isActive ? "bg-white" : "bg-ink/[0.03]"
            }`}
          >
            <div className="flex gap-3">
              <Thumb row={row} large />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/admin/produtos/${row.id}/editar`}
                    className="line-clamp-2 font-medium leading-snug hover:text-rose"
                  >
                    {row.name}
                  </Link>
                  <StatusBadge active={row.isActive} />
                </div>
                <p className="mt-0.5 truncate text-xs text-ink/55">
                  {row.brand} · {row.type === "perfume" ? "Perfume" : "Roupa"}{" "}
                  · {row.categoryName}
                </p>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                  <span>
                    <Price row={row} />
                  </span>
                  <span
                    className={`text-xs ${
                      row.totalStock === 0
                        ? "font-medium text-red-600"
                        : "text-ink/60"
                    }`}
                  >
                    {row.totalStock === 0
                      ? "Esgotado"
                      : `${row.totalStock} em estoque`}
                    <span className="text-ink/45">
                      {" "}
                      · {row.variantCount}{" "}
                      {row.variantCount === 1 ? "opção" : "opções"}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 border-t border-ink/10 pt-3">
              <ProductRowActions
                variant="card"
                id={row.id}
                name={row.name}
                isActive={row.isActive}
                isFeatured={row.isFeatured}
              />
            </div>
          </li>
        ))}
      </ul>

      {/* Computador: tabela */}
      <div className="hidden overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink/10 md:block">
        <table className="w-full text-left text-sm">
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
                  <Price row={row} />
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
                  <StatusBadge active={row.isActive} />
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
    </>
  );
}
