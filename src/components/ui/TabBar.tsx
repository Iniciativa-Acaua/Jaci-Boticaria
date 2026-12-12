"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export type Tab = {
  key: string;
  label: string;
  active: boolean;
  icon: (active: boolean) => ReactNode;
  href?: string; // vira link
  onClick?: () => void; // ou botão
  dot?: boolean; // bolinha de aviso
};

export default function TabBar({
  tabs,
  label,
  className = "",
}: {
  tabs: Tab[];
  label: string;
  className?: string; // por exemplo "md:hidden" para sumir no computador
}) {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${className}`}
    >
      <nav
        aria-label={label}
        className="pointer-events-auto flex w-full max-w-sm items-center gap-0.5 rounded-full bg-[#1b1b1d]/95 p-1.5 shadow-2xl shadow-black/30 ring-1 ring-white/10 backdrop-blur"
      >
        {tabs.map((tab) => {
          const cls = `relative flex h-12 flex-1 items-center justify-center rounded-full transition-colors ${
            tab.active
              ? "bg-white/15 text-white"
              : "text-white/80 active:bg-white/10"
          }`;

          const content = (
            <>
              {tab.icon(tab.active)}
              {tab.dot && (
                <span className="absolute left-1/2 top-2.5 ml-1.5 size-2.5 rounded-full bg-rose ring-2 ring-[#1b1b1d]" />
              )}
            </>
          );

          return tab.href ? (
            <Link
              key={tab.key}
              href={tab.href}
              aria-label={tab.label}
              aria-current={tab.active ? "page" : undefined}
              className={cls}
            >
              {content}
            </Link>
          ) : (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              aria-label={tab.label}
              className={cls}
            >
              {content}
            </button>
          );
        })}
      </nav>
    </div>
  );
}