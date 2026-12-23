"use client";

import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Slide = {
  id: string;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  imageUrl: string;
};

export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const total = slides.length;

  const prev = () => setIndex((i) => (i - 1 + total) % total);
  const next = () => setIndex((i) => (i + 1) % total);

  // Avança sozinho a cada 6s; reinicia o tempo quando o usuário interage
  useEffect(() => {
    if (total < 2) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % total), 6000);
    return () => clearTimeout(timer);
  }, [index, total]);

  return (
    <section
      aria-roledescription="carrossel"
      className="relative h-[340px] overflow-hidden rounded-3xl bg-blush md:h-[480px]"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          aria-hidden={i !== index}
          className={`absolute inset-0 transition-opacity duration-700 ${
            i === index ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={slide.imageUrl}
            alt=""
            className="absolute inset-0 size-full object-cover object-[30%_50%] md:object-center"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cream/95 via-cream/80 to-cream/25 md:via-cream/60 md:to-transparent" />

          <div className="relative flex h-full max-w-xl flex-col justify-center gap-4 px-8 md:px-16">
            <h2 className="font-serif text-4xl leading-tight md:text-6xl">
              {slide.title}
            </h2>
            {slide.subtitle && (
              <p className="text-base text-ink/70 md:text-xl">
                {slide.subtitle}
              </p>
            )}
            {slide.ctaLabel && slide.ctaHref && (
              <Link
                href={slide.ctaHref}
                className="mt-2 flex w-fit items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-white transition hover:bg-rose"
              >
                {slide.ctaLabel} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
      ))}

      {total > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Slide anterior"
            className="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink/70 text-white transition hover:bg-ink"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={next}
            aria-label="Próximo slide"
            className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-ink/70 text-white transition hover:bg-ink"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setIndex(i)}
                aria-label={`Ir para o slide ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === index ? "w-7 bg-ink" : "w-2 bg-ink/30"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}