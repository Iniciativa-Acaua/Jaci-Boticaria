import { ArrowRight } from "lucide-react";
import Link from "next/link";

export default function PromoBanners() {
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="relative flex min-h-[220px] flex-col justify-center gap-2 overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-ink to-[#3a1522] p-8 text-white">
        <p className="font-serif text-2xl text-white/90">Perfumes com até</p>
        <p className="font-serif text-6xl font-bold text-rose">50% OFF</p>
        <Link
          href="/perfumes"
          className="mt-3 flex w-fit items-center gap-2 rounded-full border border-white/60 px-5 py-2 text-sm transition hover:bg-white hover:text-ink"
        >
          Aproveitar Oferta <ArrowRight size={16} />
        </Link>
      </div>

      <div className="relative flex min-h-[220px] flex-col justify-center gap-2 overflow-hidden rounded-3xl bg-gradient-to-br from-[#f7d9de] to-[#f2b8c6] p-8">
        <p className="font-serif text-4xl leading-tight">
          Moda que
          <br />
          valoriza você
        </p>
        <p className="text-sm text-ink/70">
          Estilo e elegância em cada detalhe.
        </p>
        <Link
          href="/roupas"
          className="mt-3 flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-2 text-sm text-white transition hover:bg-rose"
        >
          Ver Coleção <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  );
}