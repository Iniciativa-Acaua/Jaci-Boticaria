"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Gem } from "lucide-react";

const messages = [
  "Frete grátis para todo o Brasil",
  "Parcele em até 12x no cartão",
];

export default function AnnouncementBar() {
  const [index, setIndex] = useState(0);

  const prev = () =>
    setIndex((i) => (i - 1 + messages.length) % messages.length);
  const next = () => setIndex((i) => (i + 1) % messages.length);

  // Troca sozinho a cada 5s; reinicia o tempo quando o usuário clica
  useEffect(() => {
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % messages.length),
      5000,
    );
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <div className="bg-ink text-xs text-white">
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4">
        <button onClick={prev} aria-label="Aviso anterior">
          <ChevronLeft size={16} />
        </button>

        <p className="flex items-center gap-2">
          <Gem size={14} className="text-rose" />
          {messages[index]}
        </p>

        <button onClick={next} aria-label="Próximo aviso">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}