"use client";

import { TriangleAlert } from "lucide-react";

// Página de erro global (error boundary do App Router): exibida quando uma rota lança exceção.
// Precisa ser Client Component; "reset" tenta renderizar o segmento novamente.
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <TriangleAlert size={56} strokeWidth={1} className="text-rose" />
      <h1 className="mt-4 font-serif text-4xl">Algo deu errado</h1>
      <p className="mt-2 text-ink/65">
        Tivemos um problema ao carregar esta página. Tente novamente em instantes.
      </p>
      <button
        onClick={reset}
        className="mt-8 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-rose"
      >
        Tentar novamente
      </button>
    </div>
  );
}
