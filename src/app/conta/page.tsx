import {
  Bell,
  BellRing,
  CalendarDays,
  ChevronRight,
  IdCard,
  KeyRound,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Ticket,
  CheckCircle2,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Avatar from "@/components/ui/Avatar";
import { requireUser } from "@/lib/auth/guard";
import { formatCpf } from "@/lib/domain/cpf";
import { formatDate, formatPrice } from "@/lib/utils/format";
import { getAccountProfile, getAccountSummary } from "@/lib/queries/account";
import { getUnreadNotificationCount } from "@/lib/queries/notifications";

function SummaryCard({
  href,
  Icon,
  label,
  value,
  autoSize = false,
}: {
  href: string;
  Icon: typeof Ticket;
  label: string;
  value: string | number;
  autoSize?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group @container rounded-2xl bg-cream/60 p-4 text-center ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:p-5"
    >
      <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-blush transition group-hover:bg-rose group-hover:text-white">
        <Icon size={20} strokeWidth={1.5} />
      </span>
      <p className="mt-2 text-xs text-ink/60 sm:mt-3">{label}</p>
      <p
        className={
          autoSize
            ? "mt-1 whitespace-nowrap font-serif text-[clamp(1rem,12cqw,2rem)] leading-tight tabular-nums"
            : "mt-1 font-serif text-2xl leading-tight sm:text-3xl"
        }
      >
        {value}
      </p>
    </Link>
  );
}

function QuickAction({
  href,
  Icon,
  children,
}: {
  href: string;
  Icon: typeof Ticket;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm transition hover:bg-blush"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-blush text-rose">
        <Icon size={17} strokeWidth={1.6} />
      </span>
      <span className="flex-1">{children}</span>
      <ChevronRight size={16} className="text-ink/40" />
    </Link>
  );
}

async function Content() {
  const user = await requireUser("/conta");
  const [profile, summary, unread] = await Promise.all([
    getAccountProfile(user.id),
    getAccountSummary(user.id),
    getUnreadNotificationCount(user.id),
  ]);
  if (!profile) redirect("/entrar");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">Área do cliente</p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Minha conta</h1>
        <p className="mt-1 text-sm text-ink/60">
          Gerencie suas informações e acompanhe suas atividades.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr] xl:grid-cols-[320px_1fr]">
        <section className="self-start rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
          <h2 className="font-serif text-xl">Meu perfil</h2>

          <div className="mt-5 flex flex-col items-center text-center">
            <Avatar name={profile.name} src={profile.avatarUrl} size={96} />
            <p className="mt-3 max-w-full break-words font-serif text-2xl">{profile.name}</p>
            <p className="max-w-full break-words text-sm text-ink/60">{profile.email}</p>
          </div>

          <dl className="mt-6 space-y-4 border-t border-ink/10 pt-5 text-sm">
            {profile.phone && (
              <div className="flex items-center gap-3">
                <Phone size={18} className="shrink-0 text-rose" />
                <div className="min-w-0">
                  <dt className="text-xs text-ink/55">Telefone</dt>
                  <dd className="font-medium">{profile.phone}</dd>
                </div>
              </div>
            )}
            {profile.cpf && (
              <div className="flex items-center gap-3">
                <IdCard size={18} className="shrink-0 text-rose" />
                <div className="min-w-0">
                  <dt className="text-xs text-ink/55">CPF</dt>
                  <dd className="font-medium">{formatCpf(profile.cpf)}</dd>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3">
              <CalendarDays size={18} className="text-rose" />
              <div>
                <dt className="text-xs text-ink/55">Membro desde</dt>
                <dd className="font-medium">{formatDate(profile.createdAt)}</dd>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck size={18} className="text-rose" />
              <div>
                <dt className="text-xs text-ink/55">Status da conta</dt>
                <dd className="flex items-center gap-1.5 font-medium">
                  <span className="size-2 rounded-full bg-green-500" /> Ativo
                </dd>
              </div>
            </div>
          </dl>

          <Link
            href="/conta/configuracoes"
            className="mt-6 block rounded-full border border-ink/20 py-2.5 text-center text-sm transition hover:border-rose hover:text-rose"
          >
            Editar perfil
          </Link>
        </section>

        <div className="space-y-6">
          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
            <h2 className="font-serif text-xl">Resumo da conta</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-4">
              <SummaryCard
                href="/conta/pedidos"
                Icon={Package}
                label="Pedidos realizados"
                value={summary.orders}
              />
              <SummaryCard
                href="/conta/cupons"
                Icon={Ticket}
                label="Cupons disponíveis"
                value={summary.available}
              />
              <SummaryCard
                href="/conta/cupons?aba=utilizados"
                Icon={CheckCircle2}
                label="Cupons utilizados"
                value={summary.used}
              />
              <SummaryCard
                href="/conta/cupons?aba=utilizados"
                Icon={Wallet}
                label="Total de descontos"
                value={formatPrice(summary.totalDiscount)}
                autoSize
              />
            </div>
          </section>

          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-6">
            <h2 className="font-serif text-xl">Ações rápidas</h2>
            <div className="mt-3 divide-y divide-ink/10">
              <QuickAction href="/conta/notificacoes" Icon={Bell}>
                <span className="flex flex-wrap items-center gap-2">
                  Ver notificações
                  {unread > 0 && (
                    <span className="rounded-full bg-rose/10 px-2 py-0.5 text-[11px] font-medium text-rose">
                      {unread} {unread === 1 ? "não lida" : "não lidas"}
                    </span>
                  )}
                </span>
              </QuickAction>
              <QuickAction href="/conta/pedidos" Icon={Package}>
                Ver meus pedidos
              </QuickAction>
              <QuickAction href="/conta/enderecos" Icon={MapPin}>
                Gerenciar endereços
              </QuickAction>
              <QuickAction href="/conta/cupons" Icon={Ticket}>
                Ver meus cupons
              </QuickAction>
              <QuickAction href="/conta/configuracoes?aba=notificacoes" Icon={BellRing}>
                Configurar notificações
              </QuickAction>
              <QuickAction href="/conta/configuracoes?aba=seguranca" Icon={KeyRound}>
                Alterar senha
              </QuickAction>
              {user.role === "admin" && (
                <QuickAction href="/admin" Icon={ShieldCheck}>
                  Ir para o painel administrativo
                </QuickAction>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="h-[500px] animate-pulse rounded-3xl bg-blush" />}>
      <Content />
    </Suspense>
  );
}