"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { UUID_RE } from "@/lib/validators/checkout";

const PAGE = "/conta/notificacoes";
const LOGIN = `/entrar?next=${PAGE}`;

// Atualiza a página e o que depende dela (sino no topo, menu e conta)
function refresh() {
  revalidatePath(PAGE);
  revalidatePath("/", "layout");
}

// Destino interno do site apenas ("/" e nunca "//outro-site")
const safeHref = (value: string) =>
  value.startsWith("/") && !value.startsWith("//") ? value : PAGE;

// Marca o aviso como lido e abre o pedido vinculado
export async function openNotificationAction(fd: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN);

  const id = String(fd.get("id") ?? "");
  const href = safeHref(String(fd.get("href") ?? ""));

  if (UUID_RE.test(id)) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.id, id),
          eq(notifications.userId, user.id),
          isNull(notifications.readAt),
        ),
      );
    refresh();
  }

  redirect(href);
}

// Marca todos os avisos da conta como lidos
export async function markAllNotificationsReadAction(_fd: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect(LOGIN);

  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  refresh();
}
