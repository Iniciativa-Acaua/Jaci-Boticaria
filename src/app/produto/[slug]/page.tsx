import { Star } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductGallery from "@/components/product/ProductGallery";
import ProductPurchase from "@/components/product/ProductPurchase";
import { formatCount } from "@/lib/utils/format";
import {
  CONCENTRATION_LABELS,
  GENDER_LABELS,
} from "@/lib/domain/product-options";
import { getProductBySlug } from "@/lib/queries/catalog";

// Página de detalhe do produto (/produto/[slug]): galeria, compra, descrição e ficha técnica.
// Serve tanto perfumes quanto roupas; a ficha muda conforme o tipo.

// Linha "rótulo / valor" da lista de detalhes.
function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-ink/10 py-3 text-sm last:border-0">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

// Conteúdo dinâmico: resolve o slug da URL e busca o produto no banco.
async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  // Slug inexistente (ou produto indisponível na consulta): mostra a página 404.
  if (!product) notFound();

  // Tipo do produto ("perfume" ou "clothing"), define o comportamento da compra.
  const kind = product.type;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery images={product.images} name={product.name} />

        <div className="space-y-6">
          <div>
            {product.badge && (
              <span className="mb-3 inline-block rounded-full bg-rose px-3 py-1 text-xs font-medium text-white">
                {product.badge}
              </span>
            )}
            <p className="text-sm uppercase tracking-widest text-ink/55">
              {product.brand}
            </p>
            <h1 className="mt-1 font-serif text-4xl leading-tight">
              {product.name}
            </h1>

            {/* Avaliação só aparece se houver nota; estrelas preenchidas pela nota arredondada. */}
            {product.rating !== null && (
              <p className="mt-3 flex items-center gap-2 text-sm text-ink/60">
                <span className="flex text-amber-500">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={16}
                      fill={n <= Math.round(product.rating!) ? "currentColor" : "none"}
                    />
                  ))}
                </span>
                <span className="font-medium text-ink">
                  {product.rating.toFixed(1).replace(".", ",")}
                </span>
                ({formatCount(product.reviewCount)} avaliações)
              </p>
            )}
          </div>

          {/* Sem variantes (tamanho/cor/volume) não há o que comprar. */}
          {product.variants.length > 0 ? (
            <ProductPurchase
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name,
                image: product.images[0]?.url ?? null,
              }}
              kind={kind}
              variants={product.variants}
            />
          ) : (
            <p className="text-ink/60">Produto indisponível no momento.</p>
          )}

          <div>
            <h2 className="mb-2 font-serif text-xl">Descrição</h2>
            <p className="whitespace-pre-line text-ink/75">{product.description}</p>
          </div>

          <div>
            <h2 className="mb-1 font-serif text-xl">Detalhes</h2>
            <dl>
              {/* Ficha de perfume: presente só quando o produto é perfume. */}
              {product.perfume && (
                <>
                  <DetailRow
                    label="Gênero"
                    value={GENDER_LABELS[product.perfume.gender]}
                  />
                  <DetailRow
                    label="Concentração"
                    value={CONCENTRATION_LABELS[product.perfume.concentration]}
                  />
                  <DetailRow
                    label="Família olfativa"
                    value={product.perfume.olfactoryFamily}
                  />
                  <DetailRow
                    label="Notas de topo"
                    value={product.perfume.topNotes.join(", ")}
                  />
                  <DetailRow
                    label="Notas de coração"
                    value={product.perfume.heartNotes.join(", ")}
                  />
                  <DetailRow
                    label="Notas de fundo"
                    value={product.perfume.baseNotes.join(", ")}
                  />
                </>
              )}

              {/* Ficha de roupa: presente só quando o produto é roupa. */}
              {product.clothing && (
                <>
                  <DetailRow
                    label="Público"
                    value={GENDER_LABELS[product.clothing.gender]}
                  />
                  <DetailRow label="Material" value={product.clothing.material} />
                  <DetailRow label="Modelagem" value={product.clothing.fit} />
                  {product.clothing.careInstructions && (
                    <DetailRow
                      label="Cuidados"
                      value={product.clothing.careInstructions}
                    />
                  )}
                </>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

// Placeholder exibido enquanto o produto carrega.
function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl animate-pulse gap-10 px-4 py-8 lg:grid-cols-2">
      <div className="aspect-square rounded-3xl bg-blush" />
      <div className="space-y-4">
        <div className="h-6 w-1/3 rounded bg-blush" />
        <div className="h-10 w-2/3 rounded bg-blush" />
        <div className="h-40 rounded-2xl bg-blush" />
      </div>
    </div>
  );
}

// Casca da rota: repassa params (Promise) ao conteúdo, que é lido sob Suspense.
export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}