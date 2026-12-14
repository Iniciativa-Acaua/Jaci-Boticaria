// Esqueleto de carregamento do catálogo (loading da rota /catalogo): imita cabeçalho, painel
// lateral (só no desktop) e 6 cards, com as mesmas proporções de CatalogView para evitar salto de layout.
export default function CatalogSkeleton() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-8 px-4 py-6">
      <div className="h-56 rounded-3xl bg-blush" />
      <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-8">
        <div className="hidden h-[600px] rounded-2xl bg-blush lg:block" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[380px] rounded-2xl bg-blush" />
          ))}
        </div>
      </div>
    </div>
  );
}