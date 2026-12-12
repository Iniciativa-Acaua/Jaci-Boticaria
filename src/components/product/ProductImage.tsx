"use client";

import { FlaskRound, Shirt } from "lucide-react";
import { useState } from "react";
import type { ProductType } from "@/lib/domain/product-options";

export default function ProductImage({
  src,
  alt,
  type,
  className = "",
}: {
  src: string | null;
  alt: string;
  type: ProductType;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon = type === "roupa" ? Shirt : FlaskRound;
    return (
      <div className="flex size-full items-center justify-center bg-gradient-to-br from-blush to-[#f2c6d2]/60">
        <Icon size={56} strokeWidth={1} className="text-rose/50" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={className}
      onError={() => setFailed(true)}
      // Se a imagem já falhou antes de o React assumir a página, detecta aqui
      ref={(el) => {
        if (el && el.complete && el.naturalWidth === 0) setFailed(true);
      }}
    />
  );
}