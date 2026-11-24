"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

type Item = {
  label: string;
  href: string;
  active: (path: string, sp: URLSearchParams) => boolean;
};

const inCatalog = (path: string) => path === "/catalogo";

const links: Item[] = [
  { label: "Home", href: "/", active: (p) => p === "/" },
  {
    label: "Perfumes",
    href: "/catalogo?tipo=perfume",
    active: (p, sp) => inCatalog(p) && sp.get("tipo") === "perfume",
  },
  {
    label: "Roupas",
    href: "/catalogo?tipo=roupa",
    active: (p, sp) => inCatalog(p) && sp.get("tipo") === "roupa",
  },
  {
    label: "Destaques",
    href: "/catalogo?destaques=1",
    active: (p, sp) => inCatalog(p) && sp.get("destaques") === "1",
  },
  {
    label: "Catálogo",
    href: "/catalogo",
    active: (p, sp) =>
      inCatalog(p) && !sp.get("tipo") && sp.get("destaques") !== "1",
  },
  { label: "Contato", href: "/contato", active: (p) => p === "/contato" },
];

export default function Nav() {
  const pathname = usePathname();
  const sp = useSearchParams();

  return (
    <nav className="bg-blush">
      <ul className="mx-auto flex max-w-7xl items-center justify-center overflow-x-auto px-4">
        {links.map((link, i) => {
          const active = link.active(pathname, sp);
          return (
            <li key={link.label} className="flex items-center">
              <Link
                href={link.href}
                className={`block whitespace-nowrap border-b-2 px-8 py-3 text-sm transition-colors ${
                  active
                    ? "border-rose font-medium"
                    : "border-transparent text-ink/80 hover:text-rose"
                }`}
              >
                {link.label}
              </Link>
              {i < links.length - 1 && (
                <span className="h-4 w-px bg-ink/20" aria-hidden />
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}