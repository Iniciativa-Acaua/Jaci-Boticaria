import { Clock, FlaskRound, Mail, Phone } from "lucide-react";
import Link from "next/link";
import { STORE } from "@/lib/domain/contact";
import NewsletterForm from "./NewsletterForm";

// Redes sociais por iniciais, para não depender de ícones de marca.
const socials = [
  { label: "Instagram", text: "IG", href: "#" },
  { label: "YouTube", text: "YT", href: "#" },
  { label: "TikTok", text: "TT", href: "#" },
  { label: "Facebook", text: "FB", href: "#" },
];

const institutional = [
  { label: "Sobre nós", href: "/sobre" },
  { label: "Fale Conosco", href: "/contato" },
  { label: "Política de Privacidade", href: "/privacidade" },
  { label: "Trocas e Devoluções", href: "/trocas" },
];

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <FlaskRound size={40} strokeWidth={1.2} className="text-rose" />
            <div className="leading-tight">
              <span className="block font-serif text-3xl">Essência</span>
              <span className="block text-[10px] text-white/70">
                Perfumes &amp; Moda
              </span>
            </div>
          </div>
          <p className="text-sm text-white/80">Sua beleza, nosso compromisso.</p>
          <div className="flex gap-3">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                aria-label={s.label}
                className="flex size-10 items-center justify-center rounded-full border border-white/40 text-xs transition hover:border-rose hover:bg-rose"
              >
                {s.text}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-medium">Institucional</h3>
          <ul className="space-y-2 text-sm text-white/75">
            {institutional.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition hover:text-rose">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-medium">Atendimento</h3>
          <ul className="space-y-3 text-sm text-white/75">
            <li className="flex items-center gap-3">
              <Phone size={18} /> {STORE.phoneLabel}
            </li>
            <li className="flex items-center gap-3">
              <Mail size={18} /> {STORE.email}
            </li>
            <li className="flex items-center gap-3">
              <Clock size={18} /> {STORE.hours}
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-medium">Receba novidades</h3>
          <p className="mb-3 text-sm text-white/75">
            Cadastre seu e-mail e fique por dentro das nossas promoções!
          </p>
          <NewsletterForm />
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-white/70">
          <p>© 2026 Essência. Todos os direitos reservados.</p>
          <p>Desenvolvido com ❤️ por Essência</p>
        </div>
      </div>
    </footer>
  );
}