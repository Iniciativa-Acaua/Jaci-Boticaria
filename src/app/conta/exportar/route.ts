import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  addresses,
  coupons,
  notifications,
  orderItems,
  orders,
  userCoupons,
  users,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Não autorizado", { status: 401 });

  const [profile] = await db
    .select({
      numero: users.number,
      nome: users.name,
      email: users.email,
      telefone: users.phone,
      cpf: users.cpf,
      cadastro: users.createdAt,
      receberPromocoes: users.notifyPromotions,
      receberAtualizacoesDePedidos: users.notifyOrders,
    })
    .from(users)
    .where(eq(users.id, user.id));

  const [enderecos, pedidos, cupons, notificacoes] = await Promise.all([
    db.select().from(addresses).where(eq(addresses.userId, user.id)),
    db.select().from(orders).where(eq(orders.userId, user.id)),
    db
      .select({ codigo: coupons.code, adicionadoEm: userCoupons.createdAt })
      .from(userCoupons)
      .innerJoin(coupons, eq(coupons.id, userCoupons.couponId))
      .where(eq(userCoupons.userId, user.id)),
    db
      .select({
        tipo: notifications.type,
        titulo: notifications.title,
        texto: notifications.body,
        lidaEm: notifications.readAt,
        criadaEm: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.userId, user.id)),
  ]);

  const itens = pedidos.length
    ? await Promise.all(
        pedidos.map((p) => db.select().from(orderItems).where(eq(orderItems.orderId, p.id))),
      )
    : [];

  const data = {
    exportadoEm: new Date().toISOString(),
    perfil: profile,
    enderecos: enderecos.map(({ id: _id, userId: _u, ...rest }) => rest),
    pedidos: pedidos.map((p, i) => ({ ...p, itens: itens[i] })),
    cupons,
    notificacoes,
  };

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="meus-dados-essencia.json"',
    },
  });
}