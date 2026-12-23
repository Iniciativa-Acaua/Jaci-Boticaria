import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/db";
import {
  coupons,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  users,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guard";
import {
  ORDER_STATUSES,
  type OrderStatus,
  type PaymentMeta,
  type PaymentMethodId,
} from "@/lib/domain/checkout";
import { variantLabel } from "@/lib/utils/format";

export const ORDERS_PAGE_SIZE = 12;

export type OrderItemDTO = {
  id: string;
  variantId: string;
  name: string;
  label: string | null;
  image: string | null;
  slug: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type OrderDTO = {
  id: string;
  number: number;
  status: OrderStatus;
  paymentMethod: PaymentMethodId;
  paymentMeta: PaymentMeta | null;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  couponCode: string | null;
  shipRecipient: string;
  shipZipCode: string;
  shipStreet: string;
  shipNumber: string;
  shipComplement: string | null;
  shipNeighborhood: string;
  shipCity: string;
  shipState: string;
  createdAt: string;
  updatedAt: string;
  // Código Pix vencido (calculado na consulta, não no render)
  pixExpired: boolean;
  items: OrderItemDTO[];
  // Só no painel admin
  customer: { id: string; name: string; email: string; phone: string | null } | null;
};

export type OrderSummaryDTO = {
  id: string;
  number: number;
  status: OrderStatus;
  paymentMethod: PaymentMethodId;
  total: number;
  itemCount: number;
  createdAt: string;
  customerName: string | null;
  customerEmail: string | null;
};

type OrderRow = typeof orders.$inferSelect;

// Nomes literais de propósito: dentro da subconsulta o drizzle não qualifica as colunas
// e "orders"."id" acabaria resolvendo para "order_items"."id".
const itemCountSql = sql<number>`(
  select coalesce(sum(oi.quantity), 0)
  from order_items oi
  where oi.order_id = orders.id
)`.mapWith(Number);

// Itens dos pedidos + variante atual (rótulo), produto (slug) e primeira imagem.
// Os dados essenciais (nome e preço) vêm do snapshot em order_items.
async function hydrateItems(
  orderIds: string[],
): Promise<Map<string, OrderItemDTO[]>> {
  const result = new Map<string, OrderItemDTO[]>();
  if (!orderIds.length) return result;

  const rows = await db
    .select({
      item: orderItems,
      productId: productVariants.productId,
      volumeMl: productVariants.volumeMl,
      size: productVariants.size,
      color: productVariants.color,
      slug: products.slug,
    })
    .from(orderItems)
    .leftJoin(productVariants, eq(productVariants.id, orderItems.variantId))
    .leftJoin(products, eq(products.id, productVariants.productId))
    .where(inArray(orderItems.orderId, orderIds))
    .orderBy(asc(orderItems.id));

  const productIds = [
    ...new Set(
      rows
        .map((r) => r.productId)
        .filter((v): v is string => Boolean(v)),
    ),
  ];

  const images = productIds.length
    ? await db
        .select({ productId: productImages.productId, url: productImages.url })
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.position))
    : [];

  for (const r of rows) {
    const hasVariant =
      r.volumeMl !== null || r.size !== null || r.color !== null;
    const label = hasVariant
      ? variantLabel({ volumeMl: r.volumeMl, size: r.size, color: r.color })
      : null;
    const image =
      (r.productId && images.find((i) => i.productId === r.productId)?.url) ||
      null;

    const list = result.get(r.item.orderId) ?? [];
    list.push({
      id: r.item.id,
      variantId: r.item.variantId,
      name: r.item.name,
      label,
      image,
      slug: r.slug ?? null,
      unitPrice: r.item.unitPrice,
      quantity: r.item.quantity,
      lineTotal: r.item.unitPrice * r.item.quantity,
    });
    result.set(r.item.orderId, list);
  }

  return result;
}

function toOrderDTO(
  o: OrderRow,
  couponCode: string | null,
  items: OrderItemDTO[],
  customer: OrderDTO["customer"] = null,
): OrderDTO {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentMeta: o.paymentMeta ?? null,
    subtotal: o.subtotal,
    shipping: o.shipping,
    discount: o.discount,
    total: o.total,
    couponCode,
    shipRecipient: o.shipRecipient,
    shipZipCode: o.shipZipCode,
    shipStreet: o.shipStreet,
    shipNumber: o.shipNumber,
    shipComplement: o.shipComplement,
    shipNeighborhood: o.shipNeighborhood,
    shipCity: o.shipCity,
    shipState: o.shipState,
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    pixExpired: Boolean(
      o.paymentMeta?.pix &&
        o.status === "pending" &&
        new Date(o.paymentMeta.pix.expiresAt).getTime() < Date.now(),
    ),
    items,
    customer,
  };
}

// ───────────── Cliente ─────────────

export async function getOrderForUser(
  userId: string,
  orderId: string,
): Promise<OrderDTO | null> {
  const [row] = await db
    .select({ order: orders, couponCode: coupons.code })
    .from(orders)
    .leftJoin(coupons, eq(coupons.id, orders.couponId))
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
    .limit(1);
  if (!row) return null;

  const items = (await hydrateItems([orderId])).get(orderId) ?? [];
  return toOrderDTO(row.order, row.couponCode ?? null, items);
}

export async function getUserOrders(userId: string): Promise<OrderSummaryDTO[]> {
  const rows = await db
    .select({ order: orders, itemCount: itemCountSql })
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(100);

  return rows.map(({ order, itemCount }) => ({
    id: order.id,
    number: order.number,
    status: order.status,
    paymentMethod: order.paymentMethod,
    total: order.total,
    itemCount,
    createdAt: order.createdAt.toISOString(),
    customerName: null,
    customerEmail: null,
  }));
}

// ───────────── Admin ─────────────

export type AdminOrdersResult = {
  items: OrderSummaryDTO[];
  total: number;
  totalPages: number;
  stats: Record<OrderStatus, number> & { all: number };
};

export async function getAdminOrders(opts: {
  q?: string;
  status?: OrderStatus;
  page: number;
}): Promise<AdminOrdersResult> {
  await requireAdmin();

  const conditions: SQL[] = [];
  if (opts.status) conditions.push(eq(orders.status, opts.status));

  const q = (opts.q ?? "").trim();
  if (q) {
    const term = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    const digits = q.replace(/^#/, "");
    const search: SQL[] = [
      ilike(users.name, term),
      ilike(users.email, term),
      ilike(orders.shipRecipient, term),
    ];
    // Busca também pelo número do pedido ("1042" ou "#1042")
    if (/^\d{1,9}$/.test(digits)) {
      search.push(sql`cast(${orders.number} as text) like ${`%${digits}%`}`);
    }
    conditions.push(or(...search)!);
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [{ value: total }], stats] = await Promise.all([
    db
      .select({
        order: orders,
        customerName: users.name,
        customerEmail: users.email,
        itemCount: itemCountSql,
      })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.number))
      .limit(ORDERS_PAGE_SIZE)
      .offset((opts.page - 1) * ORDERS_PAGE_SIZE),
    db
      .select({ value: count() })
      .from(orders)
      .innerJoin(users, eq(users.id, orders.userId))
      .where(where),
    db
      .select({ status: orders.status, value: count() })
      .from(orders)
      .groupBy(orders.status),
  ]);

  const counts = Object.fromEntries(
    ORDER_STATUSES.map((s) => [s, 0]),
  ) as Record<OrderStatus, number>;
  for (const s of stats) counts[s.status] = Number(s.value);

  return {
    items: rows.map(({ order, customerName, customerEmail, itemCount }) => ({
      id: order.id,
      number: order.number,
      status: order.status,
      paymentMethod: order.paymentMethod,
      total: order.total,
      itemCount,
      createdAt: order.createdAt.toISOString(),
      customerName,
      customerEmail,
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE)),
    stats: {
      ...counts,
      all: ORDER_STATUSES.reduce((sum, s) => sum + counts[s], 0),
    },
  };
}

export async function getAdminOrder(orderId: string): Promise<OrderDTO | null> {
  await requireAdmin();

  const [row] = await db
    .select({
      order: orders,
      couponCode: coupons.code,
      customer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
      },
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .leftJoin(coupons, eq(coupons.id, orders.couponId))
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!row) return null;

  const items = (await hydrateItems([orderId])).get(orderId) ?? [];
  return toOrderDTO(row.order, row.couponCode ?? null, items, row.customer);
}

// Pedidos com pagamento confirmado aguardando separação e envio (mais antigos primeiro).
export async function getPaidOrdersForPacking(): Promise<OrderDTO[]> {
  await requireAdmin();

  const rows = await db
    .select({
      order: orders,
      couponCode: coupons.code,
      customer: {
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
      },
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .leftJoin(coupons, eq(coupons.id, orders.couponId))
    .where(eq(orders.status, "paid"))
    .orderBy(asc(orders.createdAt), asc(orders.number));

  const items = await hydrateItems(rows.map((r) => r.order.id));
  return rows.map((row) =>
    toOrderDTO(
      row.order,
      row.couponCode ?? null,
      items.get(row.order.id) ?? [],
      row.customer,
    ),
  );
}
