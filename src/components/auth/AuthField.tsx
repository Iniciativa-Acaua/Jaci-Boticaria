"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// Campo padrão das telas de login e cadastro: rótulo, ícone à esquerda e dica opcional.

export const authInput =
  "w-full rounded-xl border border-ink/10 bg-cream/40 py-3 text-sm outline-none transition placeholder:text-ink/35 hover:border-ink/25 focus:border-rose focus:bg-white focus:ring-4 focus:ring-rose/15";

export function AuthField({
  label,
  hint,
  icon: Icon,
  children,
}: {
  label: string;
  hint?: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <span className="relative block">
        {Icon && (
          <Icon
            size={16}
            strokeWidth={1.7}
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35"
          />
        )}
        {children}
      </span>
      {hint && <span className="mt-1.5 block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}
