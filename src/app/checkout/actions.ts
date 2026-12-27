"use server";

import { and, asc, count, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/db";
import {
  addresses,
  coupons,
  orderItems,
  orders,
  productImages,
  products,
  productVariants,
  users,
} from "@/db/schema";
import { TOO_MANY, clientIp, rateLimit } from "@/lib/security/rate-limit";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createAddress,
  type AddressMutationResult,
} from "@/lib/checkout/addresses";
import { revalidateOrderPaths } from "@/lib/checkout/order-payments";
import { cancelLockedOrder } from "@/lib/checkout/orders";
import {
  createCharge,
  getPaymentProvider,
  type ChargeResult,
} from "@/lib/checkout/payment";
import { calcDiscount, couponStatus, formatDiscount } from "@/lib/domain/coupons";
import { calcShipping, type PaymentMeta } from "@/lib/domain/checkout";
import {
  notifyOrderCreated,
  notifyPaymentApproved,
} from "@/lib/notifications/orders";
import { variantLabel } from "@/lib/utils/format";
import {
  placeOrderMpSchema,
  placeOrderSchema,
  quoteSchema,
  type MpOrderInput,
  type SimulatedOrderInput,
} from "@/lib/validators/checkout";

const EXPIRED = "Sua sessão expirou. Entre novamente.";

// Impede que uma conta reserve o estoque inteiro com pedidos que nunca paga
const MAX_PENDING_ORDERS = 3;

// ───────────── Tipos compartilhados com o cliente ─────────────

export type QuoteLine = {
  variantId: string;
  productId: string | null;
  slug: string | null;
  name: string;
  image: string | null;
  label: string | null;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  stock: number;
  available: boolean;
  // true quando basta reduzir a quantidade para o estoque atual
  canAdjust: boolean;
  issue: string | null;
  lineTotal: number;
};

export type AppliedCoupon = {
  code: string;
  label: string;
  discount: number;
};

export type QuoteResult = {
  lines: QuoteLine[];
  subtotal: number;
  coupon: AppliedCoupon | null;
  couponError: string | null;
};

export type QuoteActionResult =
  | { ok: true; quote: QuoteResult }
  | { ok: false; error: string };

export type PlaceOrderResult =
  | { ok: true; orderId: string; number: number }
  | { ok: false; error: string; issues?: string[] };

// Erro de negócio lançado dentro da transação para desfazer tudo (inclusive o
// uso do cupom e o estoque) e devolver a mensagem amigável ao cliente.
class CheckoutError extends Error {
  issues?: string[];
  constructor(message: string, issues?: string[]) {
    super(message);
    this.issues = issues;
  }
}

const firstIssue = (issues: { message: string }[]) =>
  issues[0]?.message ?? "Dados inválidos";

// Junta linhas repetidas do mesmo item (o carrinho local pode ter duplicatas)
function mergeItems(items: { variantId: string; quantity: number }[]) {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item.variantId, (map.get(item.variantId) ?? 0) + item.quantity);
  }
  return [...map.entries()].map(([variantId, quantity]) => ({
    variantId,
    quantity,
  }));
}

// ───────────── Cotação (preços, estoque e cupom ao vivo) ─────────────

export async function quoteCartAction(input: unknown): Promise<QuoteActionResult> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error.issues) };

  const items = mergeItems(parsed.data.items);
  const ids = items.map((i) => i.variantId);

  const rows = await db
    .select({
      id: productVariants.id,
      productId: productVariants.productId,
      price: productVariants.price,
      compareAtPrice: productVariants.compareAtPrice,
      stock: productVariants.stock,
      volumeMl: productVariants.volumeMl,
      size: productVariants.size,
      color: productVariants.color,
      productName: products.name,
      slug: products.slug,
      isActive: products.isActive,
    })
    .from(productVariants)
    .leftJoin(products, eq(products.id, productVariants.productId))
    .where(inArray(productVariants.id, ids));

  const byId = new Map(rows.map((r) => [r.id, r]));
  const productIds = [
    ...new Set(rows.map((r) => r.productId).filter((v): v is string => Boolean(v))),
  ];
  const images = productIds.length
    ? await db
        .select({ productId: productImages.productId, url: productImages.url })
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.position))
    : [];

  const lines: QuoteLine[] = items.map(({ variantId, quantity }) => {
    const v = byId.get(variantId);

    if (!v) {
      return {
        variantId,
        productId: null,
        slug: null,
        name: "Produto indisponível",
        image: null,
        label: null,
        unitPrice: 0,
        compareAtPrice: null,
        quantity,
        stock: 0,
        available: false,
        canAdjust: false,
        issue: "Este item não está mais disponível. Remova-o do carrinho.",
        lineTotal: 0,
      };
    }

    const label = variantLabel(v);
    const base = {
      variantId,
      productId: v.productId,
      slug: v.slug,
      name: v.productName ?? "Produto",
      image: images.find((i) => i.productId === v.productId)?.url ?? null,
      label,
      unitPrice: v.price,
      compareAtPrice: v.compareAtPrice,
      quantity,
      stock: v.stock,
      canAdjust: false,
      lineTotal: v.price * quantity,
    };

    if (!v.isActive) {
      return {
        ...base,
        available: false,
        issue: "Produto indisponível no momento. Remova-o do carrinho.",
      };
    }
    if (quantity > 99) {
      return { ...base, available: false, issue: "Quantidade máxima: 99 por item." };
    }
    if (v.stock <= 0) {
      return {
        ...base,
        available: false,
        issue: "Sem estoque. Remova-o do carrinho.",
      };
    }
    if (quantity > v.stock) {
      return {
        ...base,
        available: false,
        canAdjust: true,
        issue: `Estoque insuficiente: restam ${v.stock} unidade${v.stock === 1 ? "" : "s"}.`,
      };
    }
    return { ...base, available: true, issue: null };
  });

  const subtotal = lines.reduce(
    (sum, l) => (l.available ? sum + l.lineTotal : sum),
    0,
  );

  let coupon: AppliedCoupon | null = null;
  let couponError: string | null = null;
  const code = parsed.data.couponCode;
  if (code && !(await rateLimit(`cotacao-cupom:${await clientIp()}`, 60, 10 * 60))) {
    couponError = TOO_MANY;
  } else if (code) {
    if (subtotal === 0) {
      couponError = "Adicione itens disponíveis para aplicar o cupom.";
    } else {
      const [c] = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, code))
        .limit(1);
      if (!c) {
        couponError = "Cupom não encontrado. Confira o código digitado.";
      } else {
        const status = couponStatus(c, new Date());
        if (status === "expirado") couponError = "Este cupom expirou.";
        else if (status === "esgotado")
          couponError = "Este cupom atingiu o limite de usos.";
        else if (status !== "ativo") couponError = "Este cupom não está mais válido.";
        else {
          coupon = {
            code: c.code,
            label: formatDiscount(c),
            discount: calcDiscount(c, subtotal),
          };
        }
      }
    }
  }

  return { ok: true, quote: { lines, subtotal, coupon, couponError } };
}

// ───────────── Endereço (usado no checkout e em /conta/enderecos) ─────────────

export async function saveAddressAction(
  input: unknown,
): Promise<AddressMutationResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };

  const result = await createAddress(user.id, input);
  if (result.ok) {
    revalidatePath("/conta/enderecos");
    revalidatePath("/conta");
  }
  return result;
}

// ───────────── Criação do pedido ─────────────

async function cancelNewOrder(orderId: string, meta: Partial<PaymentMeta>) {
  try {
    await db.transaction(async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .for("update")
        .limit(1);
      if (!order || order.status !== "pending") return;
      await cancelLockedOrder(tx, order, meta, new Date());
    });
  } catch (e) {
    console.error(
      "[checkout] falha ao cancelar pedido após erro no pagamento:",
      e,
    );
  }
}

export async function placeOrderAction(input: unknown): Promise<PlaceOrderResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };

  // Limita cobranças seguidas (ex.: teste de cartões roubados)
  if (!(await rateLimit(`pedido:${user.id}`, 8, 10 * 60))) {
    return { ok: false, error: TOO_MANY };
  }

  const provider = getPaymentProvider();
  // Em produção, pagamento simulado só com liberação explícita (evita "vender" sem cobrar)
  if (
    provider === "simulated" &&
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_SIMULATED_PAYMENTS !== "true"
  ) {
    console.error(
      "[checkout] pagamento simulado bloqueado em produção: configure o Mercado Pago.",
    );
    return {
      ok: false,
      error: "Pagamentos indisponíveis no momento. Tente novamente em instantes.",
    };
  }

  const parsed =
    provider === "mercadopago"
      ? placeOrderMpSchema.safeParse(input)
      : placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: firstIssue(parsed.error.issues) };
  }
  const data: MpOrderInput | SimulatedOrderInput = parsed.data;
  const items = mergeItems(data.items);

  let created: {
    orderId: string;
    number: number;
    total: number;
    description: string;
    shipping: {
      recipient: string;
      zipCode: string;
      street: string;
      number: string;
      complement: string | null;
      neighborhood: string;
      city: string;
      state: string;
    };
  };
  try {
    created = await db.transaction(async (tx) => {
      const now = new Date();

      // Trava o usuário: cliques simultâneos são atendidos um de cada vez
      await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for("update");
      const [pending] = await tx
        .select({ value: count() })
        .from(orders)
        .where(and(eq(orders.userId, user.id), eq(orders.status, "pending")));
      if (pending.value >= MAX_PENDING_ORDERS) {
        throw new CheckoutError(
          "Você já tem pedidos aguardando pagamento. Pague ou aguarde o vencimento antes de criar outro (veja em Meus pedidos).",
        );
      }

      // 1. Endereço precisa pertencer ao usuário
      const [address] = await tx
        .select()
        .from(addresses)
        .where(and(eq(addresses.id, data.addressId), eq(addresses.userId, user.id)))
        .limit(1);
      if (!address) {
        throw new CheckoutError("Selecione um endereço de entrega válido.");
      }

      // 2. Trava as variantes e confere disponibilidade/estoque pelos dados do banco
      const variantRows = await tx
        .select({
          id: productVariants.id,
          price: productVariants.price,
          stock: productVariants.stock,
          volumeMl: productVariants.volumeMl,
          size: productVariants.size,
          color: productVariants.color,
          productName: products.name,
          isActive: products.isActive,
        })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .where(
          inArray(
            productVariants.id,
            items.map((i) => i.variantId),
          ),
        )
        .orderBy(asc(productVariants.id))
        .for("update", { of: productVariants });

      const byId = new Map(variantRows.map((v) => [v.id, v]));
      const issues: string[] = [];
      const purchased: {
        variantId: string;
        name: string;
        unitPrice: number;
        quantity: number;
      }[] = [];

      for (const { variantId, quantity } of items) {
        const v = byId.get(variantId);
        if (!v) {
          issues.push("Um dos itens do carrinho não está mais disponível.");
          continue;
        }
        const label = variantLabel(v);
        const display = label ? `${v.productName} (${label})` : v.productName;
        if (!v.isActive) {
          issues.push(`${display} não está mais disponível.`);
        } else if (v.stock <= 0) {
          issues.push(`${display} está sem estoque.`);
        } else if (quantity > v.stock) {
          issues.push(
            `${display}: restam apenas ${v.stock} unidade${v.stock === 1 ? "" : "s"} em estoque.`,
          );
        } else {
          purchased.push({
            variantId,
            name: v.productName,
            unitPrice: v.price,
            quantity,
          });
        }
      }

      if (issues.length) {
        throw new CheckoutError(
          "Alguns itens precisam de ajuste antes de finalizar a compra.",
          issues,
        );
      }

      // 3. Valores sempre calculados no servidor
      const subtotal = purchased.reduce(
        (sum, l) => sum + l.unitPrice * l.quantity,
        0,
      );

      let couponId: string | null = null;
      let discount = 0;
      if (data.couponCode) {
        const [c] = await tx
          .select()
          .from(coupons)
          .where(eq(coupons.code, data.couponCode))
          .limit(1);
        if (!c) throw new CheckoutError("Cupom não encontrado.");

        const status = couponStatus(c, now);
        if (status === "expirado") throw new CheckoutError("Este cupom expirou.");
        if (status === "esgotado")
          throw new CheckoutError("Este cupom atingiu o limite de usos.");
        if (status !== "ativo")
          throw new CheckoutError("Este cupom não está mais válido.");

        // Reserva o uso de forma atômica: falha se outro pedido consumir o último uso
        const reserved = await tx
          .update(coupons)
          .set({ usesCount: sql`${coupons.usesCount} + 1` })
          .where(
            and(
              eq(coupons.id, c.id),
              eq(coupons.isActive, true),
              or(isNull(coupons.expiresAt), gt(coupons.expiresAt, now)),
              or(isNull(coupons.maxUses), sql`${coupons.usesCount} < ${coupons.maxUses}`),
            ),
          )
          .returning({ id: coupons.id });
        if (!reserved.length) {
          throw new CheckoutError("Este cupom não está mais disponível.");
        }

        couponId = c.id;
        discount = calcDiscount(c, subtotal);
      }

      const shipping = calcShipping(data.shippingOptionId, subtotal);
      const total = subtotal + shipping - discount;

      // 4. Pedido nasce pendente; a cobrança é criada no provedor depois do commit
      const [order] = await tx
        .insert(orders)
        .values({
          userId: user.id,
          status: "pending",
          paymentMethod: data.payment.method,
          paymentMeta: { provider },
          subtotal,
          shipping,
          discount,
          total,
          couponId,
          shipRecipient: address.recipient,
          shipZipCode: address.zipCode,
          shipStreet: address.street,
          shipNumber: address.number,
          shipComplement: address.complement,
          shipNeighborhood: address.neighborhood,
          shipCity: address.city,
          shipState: address.state,
        })
        .returning({ id: orders.id, number: orders.number });

      await tx.insert(orderItems).values(
        purchased.map((l) => ({
          orderId: order.id,
          variantId: l.variantId,
          name: l.name,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
        })),
      );

      for (const line of purchased) {
        await tx
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${line.quantity}` })
          .where(eq(productVariants.id, line.variantId));
      }

      return {
        orderId: order.id,
        number: order.number,
        total,
        description: `Pedido #${order.number} — ${purchased
          .map((l) => `${l.quantity}x ${l.name}`)
          .join(", ")}`,
        shipping: {
          recipient: address.recipient,
          zipCode: address.zipCode,
          street: address.street,
          number: address.number,
          complement: address.complement,
          neighborhood: address.neighborhood,
          city: address.city,
          state: address.state,
        },
      };
    });
  } catch (e) {
    if (e instanceof CheckoutError) {
      return { ok: false, error: e.message, issues: e.issues };
    }
    console.error(e);
    return {
      ok: false,
      error: "Não foi possível finalizar o pedido. Tente novamente.",
    };
  }

  // 5. Cobrança no provedor ativo (fora da transação: chamada externa)
  let charge: ChargeResult;
  try {
    charge = await createCharge(data.payment, {
      orderId: created.orderId,
      orderNumber: created.number,
      total: created.total,
      description: created.description,
      payer: {
        email: user.email,
        name: user.name,
        cpf: "cpf" in data.payment ? data.payment.cpf : null,
      },
      shipping: created.shipping,
    });
  } catch (e) {
    console.error("[checkout] erro no provedor de pagamento:", e);
    charge = {
      ok: false,
      error: "Não foi possível processar o pagamento agora. Tente novamente.",
    };
  }

  if (!charge.ok) {
    // Recusado/erro: cancela o pedido e devolve estoque e cupom
    await cancelNewOrder(created.orderId, charge.meta ?? {});
    revalidateOrderPaths(created.orderId);
    return { ok: false, error: charge.error };
  }

  const paidByProvider = charge.status === "paid";
  let alreadyNotified = false;
  // A cobrança já aconteceu: uma falha aqui não pode levar o cliente a pagar de novo
  // (o webhook confirma o pedido pela external_reference).
  try {
  alreadyNotified = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, created.orderId))
      .for("update")
      .limit(1);
    if (!order) return false;

    const prev = order.paymentMeta ?? {};
    const meta: PaymentMeta = { ...prev, ...charge.meta };
    if (prev.paidAt) meta.paidAt = prev.paidAt;
    if (prev.canceledAt) meta.canceledAt = prev.canceledAt;
    // O webhook pode ter confirmado o pagamento antes desta gravação
    const status =
      order.status === "paid" || paidByProvider ? "paid" : order.status;

    await tx
      .update(orders)
      .set({ status, paymentMeta: meta })
      .where(eq(orders.id, created.orderId));

    // Se o webhook já marcou como pago, ele já disparou o aviso de aprovação
    return Boolean(prev.paidAt) && order.status === "paid";
  });
  } catch (e) {
    console.error("[checkout] cobrança criada, mas falhou ao gravar no pedido:", created.orderId, e);
  }

  revalidatePath("/conta", "layout");
  revalidateOrderPaths(created.orderId);

  const orderId = created.orderId;
  after(async () => {
    await notifyOrderCreated(orderId);
    if (paidByProvider && !alreadyNotified) await notifyPaymentApproved(orderId);
  });

  return { ok: true, orderId, number: created.number };
}
