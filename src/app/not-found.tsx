import { SearchX } from "lucide-react";
import Link from "next/link";

// Página 404 global: exibida para rotas inexistentes ou quando uma página chama notFound().
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <SearchX size={56} strokeWidth={1} className="text-rose" />
      <h1 className="mt-4 font-serif text-4xl">Página não encontrada</h1>
      <p className="mt-2 text-ink/65">
        O endereço que você tentou abrir não existe ou foi movido.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-rose"
        >
          Voltar ao início
        </Link>
        <Link
          href="/catalogo"
          className="rounded-full border border-ink/20 bg-white px-6 py-3 text-sm transition hover:border-rose hover:text-rose"
        >
          Ver catálogo
        </Link>
      </div>
    </div>
  );
}
