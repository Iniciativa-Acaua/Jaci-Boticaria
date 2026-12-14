"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

// Hook de estado de filtros guardado na query string da URL (sem recarregar a página).

/**
 * Expõe os parâmetros atuais da URL e uma função `update` que os altera.
 * Retorna: `sp` (parâmetros atuais), `pathname`, `pending` (transição em andamento),
 * `update(mutate)` e `router`.
 */
export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();

  // Aplica `mutate` a uma cópia dos parâmetros e navega com replace (não empilha histórico).
  function update(mutate: (params: URLSearchParams) => void) {
    const next = new URLSearchParams(sp.toString());
    mutate(next);
    next.delete("page"); // qualquer mudança volta para a página 1
    const qs = next.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  return { sp, pathname, pending, update, router };
}