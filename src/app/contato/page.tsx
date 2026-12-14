import { ChevronDown, Clock, Mail, MessageCircle, Phone } from "lucide-react";
import { Suspense } from "react";
import ContactForm from "@/components/contact/ContactForm";
import { getCurrentUser } from "@/lib/auth/session";
import { FAQ, STORE } from "@/lib/domain/contact";

// Página de contato (/contato): canais de atendimento, formulário de mensagem e FAQ.
// Dados da loja e perguntas vêm de "@/lib/domain/contact".

// Preenche nome e e-mail de quem está logado.
// Lê a sessão (dado dinâmico), por isso é renderizado sob Suspense.
async function FormLoader() {
  const user = await getCurrentUser();
  return <ContactForm defaultName={user?.name} defaultEmail={user?.email} />;
}

// Cartão de canal de contato (ícone, título e valor). Vira link quando recebe href;
// sem href (ex.: horário) é apenas informativo.
function Channel({
  Icon,
  title,
  value,
  href,
}: {
  Icon: typeof Phone;
  title: string;
  value: string;
  href?: string;
}) {
  const content = (
    <>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blush">
        <Icon size={22} strokeWidth={1.5} className="text-rose" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-ink/55">{title}</span>
        <span className="block truncate font-medium">{value}</span>
      </span>
    </>
  );

  const base = "flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10";

  return href ? (
    <a href={href} className={`${base} transition hover:-translate-y-0.5 hover:shadow-md`}>
      {content}
    </a>
  ) : (
    <div className={base}>{content}</div>
  );
}

// Página estática; apenas o formulário depende da sessão e fica em Suspense.
export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blush via-[#f9e4e8] to-[#f2c6d2] px-6 py-10 sm:px-10 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-12 -top-12 size-64 rounded-full bg-white/40 blur-2xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-16 left-1/3 size-48 rounded-full bg-rose/20 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Atendimento
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Fale conosco</h1>
          <p className="mt-3 text-ink/70 sm:text-lg">
            Dúvidas, trocas ou sugestões? Escolha o canal que preferir, a gente responde
            com carinho.
          </p>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <aside className="space-y-4">
          {/* whatsapp guarda o número só com dígitos (DDI + DDD), usado em wa.me e tel:. */}
          <Channel
            Icon={MessageCircle}
            title="WhatsApp"
            value={STORE.phoneLabel}
            href={`https://wa.me/${STORE.whatsapp}`}
          />
          <Channel
            Icon={Phone}
            title="Telefone"
            value={STORE.phoneLabel}
            href={`tel:+${STORE.whatsapp}`}
          />
          <Channel
            Icon={Mail}
            title="E-mail"
            value={STORE.email}
            href={`mailto:${STORE.email}`}
          />
          <Channel Icon={Clock} title="Horário de atendimento" value={STORE.hours} />

          <div className="rounded-2xl bg-gradient-to-br from-ink via-ink to-[#3a1522] p-6 text-white">
            <p className="font-serif text-2xl leading-snug">Prefere falar agora?</p>
            <p className="mt-1 text-sm text-white/70">
              Chame a gente no WhatsApp e tire suas dúvidas na hora.
            </p>
            <a
              href={`https://wa.me/${STORE.whatsapp}`}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose px-5 py-2.5 text-sm font-medium transition hover:bg-white hover:text-ink"
            >
              <MessageCircle size={16} /> Abrir conversa
            </a>
          </div>
        </aside>

        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/10 sm:p-8">
          <h2 className="font-serif text-2xl">Envie uma mensagem</h2>
          <p className="mb-6 text-sm text-ink/60">
            Preencha o formulário e respondemos em até 1 dia útil.
          </p>

          {/* Altura fixa no skeleton evita salto de layout quando o formulário aparece. */}
          <Suspense fallback={<div className="h-[420px] animate-pulse rounded-2xl bg-blush" />}>
            <FormLoader />
          </Suspense>
        </section>
      </div>

      <section className="mx-auto max-w-3xl">
        <h2 className="text-center font-serif text-3xl">Perguntas frequentes</h2>
        <p className="mb-6 mt-1 text-center text-sm text-ink/60">
          Talvez a resposta que você procura já esteja aqui.
        </p>

        {/* FAQ em acordeão nativo (details/summary), sem JavaScript no cliente. */}
        <div className="space-y-3">
          {FAQ.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl bg-white shadow-sm ring-1 ring-ink/10"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  size={18}
                  className="shrink-0 text-rose transition group-open:rotate-180"
                />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-ink/70">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}