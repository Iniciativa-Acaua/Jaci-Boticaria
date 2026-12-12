import "server-only";
import { and, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guard";
import type { UserDTO, UserRole, UserStatus } from "@/lib/domain/users";

export const USER_PAGE_SIZE = 10;

// Início do mês no horário de Brasília, convertido para UTC (como o banco guarda)
const monthStart = sql`((date_trunc('month', now() at time zone 'America/Sao_Paulo')) at time zone 'America/Sao_Paulo') at time zone 'utc'`;

export async function getAdminUsers(f: {
  q?: string;
  status?: UserStatus;
  role?: UserRole;
  page: number;
}) {
  const admin = await requireAdmin();

  const conditions: SQL[] = [];

  if (f.q) {
    const term = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`;
    // "#1001" ou "1001" procura pelo número
    const asNumber = /^#?\d{1,9}$/.test(f.q) ? Number(f.q.replace("#", "")) : null;
    conditions.push(
      or(
        ilike(users.name, term),
        ilike(users.email, term),
        asNumber !== null ? eq(users.number, asNumber) : undefined,
      )!,
    );
  }
  if (f.status) conditions.push(eq(users.status, f.status));
  if (f.role) conditions.push(eq(users.role, f.role));

  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [{ value: total }], [stats]] = await Promise.all([
    db
      .select({
        id: users.id,
        number: users.number,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        status: users.status,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt))
      .limit(USER_PAGE_SIZE)
      .offset((f.page - 1) * USER_PAGE_SIZE),
    db.select({ value: count() }).from(users).where(where),
    // Resumo geral (sem os filtros)
    db
      .select({
        total: count(),
        active: sql<number>`count(*) FILTER (WHERE ${users.status} = 'active')`.mapWith(Number),
        blocked: sql<number>`count(*) FILTER (WHERE ${users.status} = 'blocked')`.mapWith(Number),
        newThisMonth: sql<number>`count(*) FILTER (WHERE ${users.createdAt} >= ${monthStart})`.mapWith(Number),
      })
      .from(users),
  ]);

  const ids = rows.map((r) => r.id);
  const orderCounts = ids.length
    ? await db
        .select({ userId: orders.userId, value: count() })
        .from(orders)
        .where(inArray(orders.userId, ids))
        .groupBy(orders.userId)
    : [];

  const items: UserDTO[] = rows.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
    ordersCount: orderCounts.find((o) => o.userId === u.id)?.value ?? 0,
    isSelf: u.id === admin.id,
  }));

  return {
    items,
    total,
    totalPages: Math.max(1, Math.ceil(total / USER_PAGE_SIZE)),
    stats,
  };
}