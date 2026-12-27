import { Bell } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadNotificationCount } from "@/lib/queries/notifications";

// Sino do topo: só aparece para quem está logado, com a contagem de não lidas
export default async function NotificationBellLoader() {
  const user = await getCurrentUser();
  if (!user) return null;

  const unread = await getUnreadNotificationCount(user.id);

  return (
    <Link
      href="/conta/notificacoes"
      aria-label={
        unread > 0 ? `Notificações (${unread} não lidas)` : "Notificações"
      }
      className="relative transition hover:text-rose"
    >
      <Bell size={26} strokeWidth={1.5} />
      {unread > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-ink">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}
