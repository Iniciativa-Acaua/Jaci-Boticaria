import { Bell, Lock, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import NotificationsForm from "@/components/account/settings/NotificationsForm";
import PrivacyPanel from "@/components/account/settings/PrivacyPanel";
import ProfileForm from "@/components/account/settings/ProfileForm";
import SecurityPanel from "@/components/account/settings/SecurityPanel";
import { requireUser } from "@/lib/auth/guard";
import { getAccountProfile, getActiveSessionCount } from "@/lib/queries/account";

type Props = { searchParams: Promise<{ aba?: string | string[] }> };

const TABS = [
  { key: "dados", label: "Dados pessoais", subtitle: "Atualize suas informações pessoais.", Icon: User },
  { key: "seguranca", label: "Segurança", subtitle: "Proteja o acesso à sua conta.", Icon: Lock },
  { key: "notificacoes", label: "Notificações", subtitle: "Escolha o que você quer receber.", Icon: Bell },
  { key: "privacidade", label: "Privacidade", subtitle: "Seus dados e sua conta.", Icon: ShieldCheck },
] as const;

async function Content({ searchParams }: Props) {
  const user = await requireUser("/conta/configuracoes");
  const [{ aba }, profile, sessionCount] = await Promise.all([
    searchParams,
    getAccountProfile(user.id),
    getActiveSessionCount(user.id),
  ]);
  if (!profile) redirect("/entrar");

  const key = Array.isArray(aba) ? aba[0] : aba;
  const tab = TABS.find((t) => t.key === key) ?? TABS[0];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">Preferências</p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Configurações da conta</h1>
        <p className="mt-1 text-sm text-ink/60">Personalize sua experiência na loja.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav
          aria-label="Seções das configurações"
          className="grid min-w-0 grid-cols-2 gap-1 rounded-2xl bg-white p-2 shadow-sm ring-1 ring-ink/10 lg:flex lg:flex-col lg:self-start"
        >
          {TABS.map(({ key: k, label, Icon }) => (
            <Link
              key={k}
              href={k === "dados" ? "/conta/configuracoes" : `/conta/configuracoes?aba=${k}`}
              aria-current={tab.key === k ? "page" : undefined}
              className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm transition sm:justify-start sm:gap-3 sm:px-4 lg:py-3 ${
                tab.key === k
                  ? "bg-blush font-medium text-ink"
                  : "text-ink/70 hover:bg-blush/60 hover:text-ink"
              }`}
            >
              <Icon
                size={18}
                strokeWidth={1.6}
                className={`hidden shrink-0 sm:block ${tab.key === k ? "text-rose" : ""}`}
              />
              {label}
            </Link>
          ))}
        </nav>

        <section className="min-w-0 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-ink/10 sm:p-8">
          <h2 className="font-serif text-2xl">{tab.label}</h2>
          <p className="mb-6 text-sm text-ink/60">{tab.subtitle}</p>

          {tab.key === "dados" && <ProfileForm profile={profile} />}
          {tab.key === "seguranca" && <SecurityPanel sessionCount={sessionCount} />}
          {tab.key === "notificacoes" && (
            <NotificationsForm
              promotions={profile.notifyPromotions}
              orders={profile.notifyOrders}
            />
          )}
          {tab.key === "privacidade" && <PrivacyPanel />}
        </section>
      </div>
    </div>
  );
}

export default function SettingsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-[500px] animate-pulse rounded-3xl bg-blush" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}