import {
  Bell,
  BellRing,
  CheckCheck,
  ChevronRight,
  CreditCard,
  PackageCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/guard";
import type { NotificationType } from "@/lib/domain/notifications";
import {
  getNotifications,
  getUnreadNotificationCount,
  type NotificationDTO,
} from "@/lib/queries/notifications";
import { formatDateTime } from "@/lib/utils/format";
import {
  markAllNotificationsReadAction,
  openNotificationAction,
} from "./actions";

const TYPE_ICON: Record<NotificationType, typeof Bell> = {
  order_created: ShoppingBag,
  payment_approved: CreditCard,
  order_shipped: Truck,
  order_delivered: PackageCheck,
  order_canceled: XCircle,
};

const TYPE_TONE: Record<NotificationType, string> = {
  order_created: "bg-blush text-rose",
  payment_approved: "bg-green-50 text-green-700",
  order_shipped: "bg-blue-50 text-blue-700",
  order_delivered: "bg-emerald-50 text-emerald-700",
  order_canceled: "bg-red-50 text-red-700",
};

const CARD =
  "flex w-full items-start gap-3 rounded-2xl p-4 text-left transition sm:p-5";

function ItemBody({ n, unread }: { n: NotificationDTO; unread: boolean }) {
  const Icon = TYPE_ICON[n.type] ?? Bell;
  const tone = TYPE_TONE[n.type] ?? "bg-blush text-rose";
  return (
    <>
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tone}`}
      >
        <Icon size={18} strokeWidth={1.7} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={`text-sm ${unread ? "font-semibold" : "font-medium"}`}
          >
            {n.title}
          </span>
          {unread && (
            <span className="rounded-full bg-rose/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose">
              Nova
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-sm text-ink/65">{n.body}</span>
        <span className="mt-1 block text-xs text-ink/45">
          {formatDateTime(n.createdAt)}
        </span>
      </span>
    </>
  );
}

async function Content() {
  const user = await requireUser("/conta/notificacoes");
  const [items, unread] = await Promise.all([
    getNotifications(user.id),
    getUnreadNotificationCount(user.id),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-rose">
            Avisos
          </p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Notificações</h1>
          <p className="mt-1 text-sm text-ink/60">
            {unread > 0
              ? `Você tem ${unread} ${unread === 1 ? "aviso não lido" : "avisos não lidos"}.`
              : "Atualizações dos seus pedidos aparecem aqui."}
          </p>
        </div>

        {unread > 0 && (
          <form action={markAllNotificationsReadAction}>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-full border border-ink/20 bg-white px-5 py-2.5 text-sm transition hover:border-rose hover:text-rose"
            >
              <CheckCheck size={16} /> Marcar todas como lidas
            </button>
          </form>
        )}
      </header>

      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-ink/15 bg-white px-6 py-16 text-center">
          <BellRing size={44} strokeWidth={1} className="text-rose" />
          <p className="mt-3 font-medium">Nenhuma notificação por aqui</p>
          <p className="mt-1 max-w-sm text-sm text-ink/60">
            Quando seu pedido for recebido, pago, enviado, entregue ou
            cancelado, o aviso aparece nesta página.
          </p>
          <Link
            href="/conta/pedidos"
            className="mt-6 rounded-full bg-ink px-6 py-2.5 text-sm text-white transition hover:bg-rose"
          >
            Ver meus pedidos
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((n) => {
            const unreadItem = !n.readAt;
            const href = n.href ?? "/conta/notificacoes";
            return (
              <li
                key={n.id}
                className={`rounded-2xl bg-white shadow-sm ring-1 ${
                  unreadItem ? "ring-rose/30" : "ring-ink/10"
                }`}
              >
                {unreadItem ? (
                  // Abre o pedido e marca como lido (funciona sem JavaScript)
                  <form action={openNotificationAction}>
                    <input type="hidden" name="id" value={n.id} />
                    <input type="hidden" name="href" value={href} />
                    <button
                      type="submit"
                      aria-label={`Marcar como lida e abrir: ${n.title}`}
                      className={`${CARD} rounded-2xl hover:bg-cream/60`}
                    >
                      <ItemBody n={n} unread />
                      <ChevronRight
                        size={18}
                        className="mt-2 shrink-0 text-ink/30"
                      />
                    </button>
                  </form>
                ) : n.href ? (
                  <Link
                    href={n.href}
                    className={`${CARD} rounded-2xl hover:bg-cream/60`}
                  >
                    <ItemBody n={n} unread={false} />
                    <ChevronRight
                      size={18}
                      className="mt-2 shrink-0 text-ink/30"
                    />
                  </Link>
                ) : (
                  <div className={CARD}>
                    <ItemBody n={n} unread={false} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {items.length > 0 && (
        <p className="text-center text-xs text-ink/45">
          Os avisos também são enviados por e-mail e WhatsApp conforme suas
          preferências em{" "}
          <Link
            href="/conta/configuracoes?aba=notificacoes"
            className="text-rose hover:underline"
          >
            Configurações → Notificações
          </Link>
          .
        </p>
      )}
    </div>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] animate-pulse rounded-3xl bg-blush" />
      }
    >
      <Content />
    </Suspense>
  );
}
