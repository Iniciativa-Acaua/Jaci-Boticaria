"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { toggleFavorite } from "@/src/app/favoritos/actions";

export default function FavoriteButton({
  productId,
  initial,
  className = "",
}: {
  productId: string;
  initial: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const [liked, setLiked] = useOptimistic(initial);

  return (
    <button
      type="button"
      aria-label={liked ? "Remover dos favoritos" : "Favoritar"}
      aria-pressed={liked}
      onClick={() =>
        start(async () => {
          setLiked(!liked);
          const r = await toggleFavorite(productId);
          if (r === "login") {
            router.push(
              `/entrar?next=${encodeURIComponent(location.pathname + location.search)}`,
            );
            return;
          }
          router.refresh();
        })
      }
      className={`flex size-11 items-center justify-center rounded-full bg-white/80 backdrop-blur transition hover:bg-white sm:size-9 ${
        liked ? "text-rose" : "text-ink/70 hover:text-rose"
      } ${className}`}
    >
      <Heart size={18} strokeWidth={1.6} fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
