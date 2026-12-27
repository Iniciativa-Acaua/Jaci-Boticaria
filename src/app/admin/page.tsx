import {
  ChevronRight,
  Clock,
  ExternalLink,
  Mail,
  Newspaper,
  Package,
  PackageCheck,
  Plus,
  ReceiptText,
  Tags,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import OrderStatusBadge from "@/components/order/OrderStatusBadge";
import { requireAdmin } from "@/lib/auth/guard";
import { getAdminDashboard } from "@/lib/queries/admin";
import { formatDateTime, formatPrice } from "@/lib/utils/format";

function Stat({
  label,
  value,
  hint,
  Icon,
  autoSize = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  Icon: typeof ReceiptText;
  autoSize?: boolean;
}) {
  return (
    <div className="@container rounded-2xl bg-white p-5 shadow-sm ring-1 ring-ink/10">
      <div className="flex items-start justify-between gap-2">
        <p className="pt-1 text-xs font-medium text-ink/55">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blush">
          <Icon size={18} strokeWidth={1.5} className="text-rose" />
        </span>
      </div>
      <p
        className={
          autoSize
            ? "mt-2 font-serif text-[length:clamp(1.25rem,12cqw,2rem)] leading-tight whitespace-nowrap tabular-nums"
            : "mt-2 font-serif text-3xl leading-tight"
        }
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
    </div>
  );
}

async function Content() {
  const user = await requireAdmin();
  const d = await getAdminDashboard();
  const firstName = user.name.split(" ")[0];

  const quick = [
    {
      href: "/admin/pedidos/pagos",
      label: "A separar",
      desc: "Separe e envie",
      Icon: PackageCheck,
      badge: d.orders.paid > 0 ? `${d.orders.paid} pagos` : null,
      tone: "green",
    },
    {
      href: "/admin/pedidos",
      label: "Pedidos",
      desc: "Status e histórico",
      Icon: ReceiptText,
      badge: d.orders.pending > 0 ? `${d.orders.pending} aguardando` : null,
      tone: "rose",
    },
    {
      href: "/admin/produtos",
      label: "Produtos",
      desc: "Gerencie o catálogo",
      Icon: Package,
      badge: null,
      tone: "rose",
    },
    {
      href: "/admin/produtos/novo",
      label: "Novo produto",
      desc: "Perfume ou roupa",
      Icon: Plus,
      badge: null,
      tone: "rose",
    },
    {
      href: "/admin/categorias",
      label: "Categorias",
      desc: "Organize o catálogo",
      Icon: Tags,
      badge: null,
      tone: "rose",
    },
    {
      href: "/admin/cupons",
      label: "Cupons",
      desc: "Crie e acompanhe",
      Icon: Ticket,
      badge: null,
      tone: "rose",
    },
    {
      href: "/admin/usuarios",
      label: "Usuários",
      desc: "Contas e papéis",
      Icon: Users,
      badge: null,
      tone: "rose",
    },
    {
      href: "/admin/mensagens",
      label: "Mensagens",
      desc: "Contatos do site",
      Icon: Mail,
      badge: d.messages.unread > 0 ? `${d.messages.unread} não lidas` : null,
      tone: "rose",
    },
    {
      href: "/admin/newsletter",
      label: "Newsletter",
      desc: "Inscritos do rodapé",
      Icon: Newspaper,
      badge: null,
      tone: "rose",
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Visão geral
          </p>
          <h1 className="mt-1 font-serif text-4xl">Dashboard</h1>
          <p className="mt-1 text-sm text-ink/60">
            Olá, {firstName}. Aqui está o resumo da loja.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose"
          >
            <ExternalLink size={16} /> Ir para o site
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat
          label="Pedidos"
          value={d.orders.total}
          hint={
            d.orders.paid > 0
              ? `${d.orders.paid} ${d.orders.paid === 1 ? "pronto" : "prontos"} para envio`
              : d.orders.pending > 0
                ? `${d.orders.pending} aguardando pagamento`
                : "Nenhum aguardando pagamento"
          }
          Icon={ReceiptText}
        />
        <Stat
          label="Receita confirmada"
          value={formatPrice(d.revenueCents)}
          hint="Pedidos pagos, enviados e entregues"
          Icon={Wallet}
          autoSize
        />
        <Stat
          label="Produtos ativos"
          value={d.products.active}
          hint={`de ${d.products.total} no catálogo`}
          Icon={Package}
        />
        <Stat
          label="Usuários"
          value={d.users.total}
          hint={`${d.coupons.active} ${d.coupons.active === 1 ? "cupom ativo" : "cupons ativos"}`}
          Icon={Users}
        />
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl">Acesso rápido</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {quick.map(({ href, label, desc, Icon, badge, tone }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-w-0 flex-col gap-2.5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:gap-4"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blush transition group-hover:bg-rose sm:size-11">
                <Icon
                  size={20}
                  strokeWidth={1.5}
                  className="text-rose transition group-hover:text-white"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                  {label}
                  {badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        tone === "green"
                          ? "bg-green-100 text-green-700"
                          : "bg-rose/10 text-rose"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block truncate text-xs text-ink/55">
                  {desc}
                </span>
              </span>
              <ChevronRight
                size={16}
                className="hidden shrink-0 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-rose sm:block"
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-ink/10">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-5 py-4">
          <h2 className="font-serif text-xl sm:text-2xl">Pedidos recentes</h2>
          <Link
            href="/admin/pedidos"
            className="flex shrink-0 items-center gap-1 whitespace-nowrap text-sm text-rose transition hover:underline"
          >
            Ver todos <ChevronRight size={16} />
          </Link>
        </div>

        {d.recentOrders.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="flex items-center justify-center gap-2 font-serif text-xl">
              <Clock size={18} className="text-rose" /> Nenhum pedido ainda
            </p>
            <p className="mt-1 text-sm text-ink/55">
              Os pedidos finalizados no checkout aparecem aqui.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-ink/10">
            {d.recentOrders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/admin/pedidos/${o.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3.5 text-sm transition hover:bg-cream/60"
                >
                  <span className="font-medium">#{o.number}</span>
                  <span className="min-w-0 flex-1 basis-32 truncate text-ink/70">
                    {o.customerName}
                  </span>
                  <span className="hidden text-xs text-ink/50 sm:inline">
                    {formatDateTime(o.createdAt)}
                  </span>
                  <OrderStatusBadge status={o.status} />
                  <span className="w-24 text-right font-semibold tabular-nums">
                    {formatPrice(o.total)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <Suspense
        fallback={
          <div className="h-[600px] animate-pulse rounded-3xl bg-blush" />
        }
      >
        <Content />
      </Suspense>
    </main>
  );
}
