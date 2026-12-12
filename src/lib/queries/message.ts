import "server-only";
import { and, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guard";
import type { MessageDTO } from "@/lib/domain/contact";

export const MESSAGE_PAGE_SIZE = 10;

export async function getAdminMessages(f: {
  q?: string;
  unreadOnly: boolean;
  page: number;
}) {
  await requireAdmin();

  const conditions: SQL[] = [];

  if (f.unreadOnly) conditions.push(eq(contactMessages.isRead, false));
  if (f.q) {
    const term = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(contactMessages.name, term),
        ilike(contactMessages.email, term),
        ilike(contactMessages.message, term),
      )!,
    );
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [{ value: total }], [stats]] = await Promise.all([
    db
      .select()
      .from(contactMessages)
      .where(where)
      .orderBy(desc(contactMessages.createdAt))
      .limit(MESSAGE_PAGE_SIZE)
      .offset((f.page - 1) * MESSAGE_PAGE_SIZE),
    db.select({ value: count() }).from(contactMessages).where(where),
    db
      .select({
        total: count(),
        unread: sql<number>`count(*) FILTER (WHERE ${contactMessages.isRead} = false)`.mapWith(Number),
      })
      .from(contactMessages),
  ]);

  const items: MessageDTO[] = rows.map((m) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    phone: m.phone,
    subject: m.subject,
    message: m.message,
    isRead: m.isRead,
    createdAt: m.createdAt.toISOString(),
  }));

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / MESSAGE_PAGE_SIZE)),
    stats,
  };
}
export async function getUnreadMessageCount() {
  await requireAdmin();
  const [row] = await db
    .select({ value: count() })
    .from(contactMessages)
    .where(eq(contactMessages.isRead, false));
  return row?.value ?? 0;
}