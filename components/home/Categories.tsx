import {
  FlaskRound,
  Gift,
  Handbag,
  Shirt,
  Sparkles,
  Tag,
} from "lucide-react";
import Link from "next/link";

const categories = [
  { label: "Perfumes", href: "/catalogo?tipo=perfume", Icon: FlaskRound },
  { label: "Roupas", href: "/catalogo?tipo=roupa", Icon: Shirt },
  { label: "Vestidos", href: "/catalogo?categoria=vestidos", Icon: Sparkles },
  { label: "Acessórios", href: "/catalogo?categoria=acessorios", Icon: Handbag },
  { label: "Presentes", href: "/catalogo?categoria=kits-e-presentes", Icon: Gift },
  { label: "Ofertas", href: "/catalogo?promo=1", Icon: Tag },
];

export default function Categories() {
  return (
    <section className="grid grid-cols-3 gap-3 md:grid-cols-6 md:gap-4">
      {categories.map(({ label, href, Icon }) => (
        <Link
          key={label}
          href={href}
          className="group flex flex-col items-center gap-3 rounded-2xl bg-blush px-3 py-5 text-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
        >
          <Icon
            size={40}
            strokeWidth={1.1}
            className="text-ink transition group-hover:text-rose"
          />
          {label}
        </Link>
      ))}
    </section>
  );
}