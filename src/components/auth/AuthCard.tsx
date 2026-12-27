import {
  FlaskRound,
  Heart,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import type { ReactNode } from "react";

const PERKS = [
  {
    Icon: Sparkles,
    title: "Curadoria exclusiva",
    text: "Perfumes e peças selecionadas a dedo.",
  },
  {
    Icon: Truck,
    title: "Entrega para todo o Brasil",
    text: "Frete grátis acima de R$ 299 na entrega padrão.",
  },
  {
    Icon: ShieldCheck,
    title: "Pagamento seguro",
    text: "Pix, boleto ou cartão em até 6x sem juros.",
  },
  {
    Icon: Heart,
    title: "Vantagens de membro",
    text: "Cupons e novidades antes de todo mundo.",
  },
];

// Casca das telas de login e cadastro: painel da marca à esquerda (computador)
// e formulário à direita, com cabeçalho compacto da marca no celular.
export default function AuthCard({
  eyebrow,
  title,
  subtitle,
  footer,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12 lg:py-16">
      <div className="overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-rose/10 ring-1 ring-ink/5 lg:grid lg:grid-cols-[1fr_1.08fr]">
        {/* Painel da marca (só no computador) */}
        <aside className="relative isolate hidden overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 -z-10 size-80 rounded-full bg-rose/35 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 -left-24 -z-10 size-80 rounded-full bg-rose/20 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]"
          />

          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15">
                <FlaskRound size={24} strokeWidth={1.3} className="text-rose" />
              </span>
              <div>
                <p className="font-serif text-2xl leading-none">Essência</p>
                <p className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-white/45">
                  Perfumes &amp; Moda
                </p>
              </div>
            </div>

            <p className="mt-12 font-serif text-[2.1rem] leading-[1.15] xl:text-[2.5rem]">
              Sua beleza,{" "}
              <span className="italic text-rose">nosso compromisso.</span>
            </p>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Perfumes marcantes e roupas que vestem a sua essência, com
              cuidado do carrinho à sua porta.
            </p>

            <ul className="mt-10 space-y-4">
              {PERKS.map(({ Icon, title: t, text }) => (
                <li key={t} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-rose ring-1 ring-white/10">
                    <Icon size={16} strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-white">
                      {t}
                    </span>
                    <span className="block text-xs leading-relaxed text-white/50">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative mt-10 text-xs text-white/35">
            © Essência · Perfumes &amp; Moda
          </p>
        </aside>

        {/* Formulário */}
        <div className="px-5 py-8 sm:px-10 sm:py-12 lg:px-12 xl:px-14">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex size-11 items-center justify-center rounded-full bg-blush">
              <FlaskRound size={23} strokeWidth={1.3} className="text-rose" />
            </span>
            <div>
              <p className="font-serif text-2xl leading-none">Essência</p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-ink/45">
                Perfumes &amp; Moda
              </p>
            </div>
          </div>

          <div className="mb-7">
            {eyebrow && (
              <p className="text-xs font-medium uppercase tracking-widest text-rose">
                {eyebrow}
              </p>
            )}
            <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink/60">
              {subtitle}
            </p>
          </div>

          {children}

          <p className="mt-8 border-t border-ink/10 pt-6 text-center text-sm text-ink/60">
            {footer}
          </p>
        </div>
      </div>
    </div>
  );
}
