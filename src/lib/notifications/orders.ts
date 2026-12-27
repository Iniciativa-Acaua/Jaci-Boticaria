import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications, orderItems, orders, users } from "@/db/schema";
import {
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
  type PaymentMeta,
  type PaymentMethodId,
} from "@/lib/domain/checkout";
import type { NotificationType } from "@/lib/domain/notifications";
import { getAppUrl } from "@/lib/utils/app-url";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";
import { sendEmail } from "./email";
import { sendCustomerWhatsApp, sendOwnerWhatsApp } from "./whatsapp";

// Eventos de pedido: aviso no site (sino), e-mail (Resend) e WhatsApp do
// cliente (Cloud API da Meta) + WhatsApp da loja. A preferência "Atualizações
// de pedidos" controla e-mail e WhatsApp; o aviso no site é sempre registrado.
// Todas as funções engolem erros: notificação nunca desfaz um pedido.

type NotifyItem = { name: string; quantity: number; unitPrice: number };

type OrderForNotify = {
  id: string;
  userId: string;
  number: number;
  status: OrderStatus;
  paymentMethod: PaymentMethodId;
  paymentMeta: PaymentMeta | null;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  shipRecipient: string;
  shipCity: string;
  shipState: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  notifyOrders: boolean;
  items: NotifyItem[];
};

async function loadOrder(orderId: string): Promise<OrderForNotify | null> {
  const [row] = await db
    .select({
      order: orders,
      customerName: users.name,
      customerEmail: users.email,
      customerPhone: users.phone,
      notifyOrders: users.notifyOrders,
    })
    .from(orders)
    .innerJoin(users, eq(users.id, orders.userId))
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!row) return null;

  const items = await db
    .select({
      name: orderItems.name,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.id));

  const o = row.order;
  return {
    id: o.id,
    userId: o.userId,
    number: o.number,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentMeta: o.paymentMeta ?? null,
    subtotal: o.subtotal,
    shipping: o.shipping,
    discount: o.discount,
    total: o.total,
    shipRecipient: o.shipRecipient,
    shipCity: o.shipCity,
    shipState: o.shipState,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerPhone: row.customerPhone,
    notifyOrders: row.notifyOrders,
    items,
  };
}

const firstNameOf = (o: OrderForNotify) =>
  o.customerName.trim().split(/\s+/)[0] || o.customerName;

// ───────────── HTML dos e-mails ─────────────

const esc = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function emailLayout(title: string, order: OrderForNotify, body: string): string {
  const appUrl = getAppUrl();
  const link = appUrl ? `${appUrl}/pedido/${order.id}` : null;
  return `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;background:#fcf7f5;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;">
    <div style="max-width:560px;margin:0 auto;padding:24px 16px;">
      <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#e8628c;margin:0 0 4px;">Essência</p>
      <h1 style="font-size:24px;margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;">${title}</h1>
      <div style="background:#ffffff;border-radius:16px;padding:20px;border:1px solid #eee;">${body}</div>
      ${
        link
          ? `<p style="margin:20px 0 8px;"><a href="${link}" style="display:inline-block;background:#0a0a0a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:14px;">Acompanhar pedido #${order.number}</a></p>`
          : ""
      }
      <p style="font-size:12px;color:#777777;margin-top:20px;">Essência · Perfumes e Moda<br/>Este é um e-mail automático, não responda.</p>
    </div>
  </body>
</html>`;
}

function itemsHtml(order: OrderForNotify): string {
  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:6px 0;font-size:14px;">${i.quantity}× ${esc(i.name)}</td>
        <td style="padding:6px 0;font-size:14px;text-align:right;white-space:nowrap;">${formatPrice(i.unitPrice * i.quantity)}</td>
      </tr>`,
    )
    .join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border-top:1px solid #eee;">
      ${rows}
      <tr>
        <td style="padding:10px 0 0;font-size:12px;color:#666666;">Entrega</td>
        <td style="padding:10px 0 0;font-size:12px;color:#666666;text-align:right;">${order.shipping === 0 ? "Grátis" : formatPrice(order.shipping)}</td>
      </tr>
      ${
        order.discount > 0
          ? `<tr>
              <td style="padding:4px 0 0;font-size:12px;color:#15803d;">Desconto</td>
              <td style="padding:4px 0 0;font-size:12px;color:#15803d;text-align:right;">- ${formatPrice(order.discount)}</td>
            </tr>`
          : ""
      }
      <tr>
        <td style="padding:12px 0 0;font-size:15px;font-weight:bold;border-top:1px solid #eee;">Total</td>
        <td style="padding:12px 0 0;font-size:18px;font-weight:bold;text-align:right;border-top:1px solid #eee;">${formatPrice(order.total)}</td>
      </tr>
    </table>`;
}

function paymentInstructionsHtml(order: OrderForNotify): string {
  const meta = order.paymentMeta;
  const box = (inner: string) =>
    `<div style="margin-top:14px;font-size:14px;line-height:1.5;">${inner}</div>`;

  if (order.paymentMethod === "pix" && meta?.pix) {
    return box(`<p style="margin:0 0 8px;">Pague com Pix copiando o código abaixo (válido até ${formatDateTime(meta.pix.expiresAt)}) ou leia o QR Code na página do pedido.</p>
      <p style="margin:0;font-family:Consolas,monospace;font-size:12px;word-break:break-all;background:#fcf7f5;padding:10px;border-radius:8px;">${esc(meta.pix.code)}</p>`);
  }
  if (order.paymentMethod === "boleto" && meta?.boleto) {
    return box(`<p style="margin:0 0 8px;">Pague o boleto em qualquer banco ou lotérica até ${formatDate(meta.boleto.dueDate)}${meta.boleto.url ? `. <a href="${esc(meta.boleto.url)}" style="color:#e8628c;">Abrir boleto</a>` : ""}.</p>
      <p style="margin:0;font-family:Consolas,monospace;font-size:12px;word-break:break-all;background:#fcf7f5;padding:10px;border-radius:8px;">${esc(meta.boleto.line)}</p>`);
  }
  if (order.paymentMethod === "credit_card") {
    return box("<p style=\"margin:0;\">O emissor do cartão está analisando o pagamento. Assim que for aprovado, avisaremos por e-mail.</p>");
  }
  return box("<p style=\"margin:0;\">Aguardando a confirmação do pagamento.</p>");
}

// ───────────── Textos do WhatsApp da loja ─────────────

function ownerAdminUrl(orderId: string): string | null {
  const appUrl = getAppUrl();
  return appUrl ? `${appUrl}/admin/pedidos/${orderId}` : null;
}

function ownerNewOrderText(o: OrderForNotify): string {
  const items = o.items
    .map((i) => `${i.quantity}x ${i.name}`)
    .join(", ");
  const payLabel = PAYMENT_METHOD_LABELS[o.paymentMethod];
  const payStatus = o.status === "paid" ? "pago" : "aguardando pagamento";
  const adminUrl = ownerAdminUrl(o.id);
  return [
    `🛒 Novo pedido #${o.number} — Essência`,
    `Cliente: ${o.customerName}`,
    `Itens: ${items}`,
    `Total: ${formatPrice(o.total)}`,
    `Pagamento: ${payLabel} (${payStatus})`,
    `Entrega: ${o.shipRecipient} — ${o.shipCity}/${o.shipState}`,
    ...(adminUrl ? [`Ver no painel: ${adminUrl}`] : []),
  ].join("\n");
}

function ownerPaidText(o: OrderForNotify): string {
  const adminUrl = ownerAdminUrl(o.id);
  return [
    `✅ Pagamento confirmado — pedido #${o.number}`,
    `Cliente: ${o.customerName}`,
    `Total: ${formatPrice(o.total)} (${PAYMENT_METHOD_LABELS[o.paymentMethod]})`,
    ...(adminUrl ? [`Ver no painel: ${adminUrl}`] : []),
  ].join("\n");
}

// ───────────── Textos de cada evento ─────────────

type NotifyEvent = "created" | "paid" | "shipped" | "delivered" | "canceled";

type EventCopy = {
  type: NotificationType;
  // Central de notificações do site
  title: string;
  body: string;
  // E-mail ao cliente
  emailSubject: string;
  emailTitle: string;
  emailBody: string;
  // Resumo de uma linha para o template de WhatsApp do cliente
  whatsapp: string;
  // Texto para o WhatsApp da dona (ausente = não avisa a dona)
  owner?: string;
};

const p = (inner: string) =>
  `<p style="margin:0 0 8px;font-size:14px;line-height:1.5;">${inner}</p>`;

function buildCopy(event: NotifyEvent, o: OrderForNotify): EventCopy {
  const n = o.number;
  const total = formatPrice(o.total);
  const name = firstNameOf(o);
  const wasPaid = Boolean(o.paymentMeta?.paidAt);

  if (event === "created") {
    let summary: string;
    let wa: string;
    if (o.paymentMethod === "pix") {
      summary = `Recebemos seu pedido de ${total}. Pague com Pix para confirmar.`;
      wa = `Pedido recebido! Total ${total}. Pague com Pix pela página do pedido.`;
    } else if (o.paymentMethod === "boleto" && o.paymentMeta?.boleto) {
      const due = formatDate(o.paymentMeta.boleto.dueDate);
      summary = `Recebemos seu pedido de ${total}. O boleto vence em ${due}.`;
      wa = `Pedido recebido! Total ${total}. Pague o boleto até ${due}.`;
    } else if (o.paymentMethod === "credit_card") {
      summary = `Recebemos seu pedido de ${total}. O pagamento está em análise pela operadora do cartão.`;
      wa = `Pedido recebido! Total ${total}. Pagamento em análise pela operadora.`;
    } else {
      summary = `Recebemos seu pedido de ${total}. Aguardando a confirmação do pagamento.`;
      wa = `Pedido recebido! Total ${total}. Aguardando a confirmação do pagamento.`;
    }
    return {
      type: "order_created",
      title: `Pedido #${n} recebido`,
      body: summary,
      emailSubject: `Pedido #${n} recebido — Essência`,
      emailTitle: `Recebemos seu pedido #${n}`,
      emailBody: `${p(`Olá, ${esc(name)}! Seu pedido foi registrado com sucesso.`)}${paymentInstructionsHtml(o)}${itemsHtml(o)}`,
      whatsapp: wa,
      owner: ownerNewOrderText(o),
    };
  }

  if (event === "paid") {
    return {
      type: "payment_approved",
      title: "Pagamento aprovado",
      body: `O pagamento do pedido #${n} (${total}) foi confirmado. Já estamos preparando tudo.`,
      emailSubject: `Pagamento aprovado — Pedido #${n} — Essência`,
      emailTitle: `Pagamento aprovado — pedido #${n}`,
      emailBody: `${p(`Seu pagamento de ${total} foi confirmado! O pedido #${n} já está sendo preparado.`)}${itemsHtml(o)}`,
      whatsapp: `Pagamento do pedido #${n} confirmado (${total}). Já estamos preparando tudo!`,
      owner: ownerPaidText(o),
    };
  }

  if (event === "shipped") {
    const where = `${esc(o.shipRecipient)} (${esc(o.shipCity)}/${esc(o.shipState)})`;
    return {
      type: "order_shipped",
      title: `Pedido #${n} enviado`,
      body: `Seu pedido saiu para entrega em nome de ${o.shipRecipient} (${o.shipCity}/${o.shipState}).`,
      emailSubject: `Pedido #${n} enviado — Essência`,
      emailTitle: `Seu pedido #${n} foi enviado`,
      emailBody: `${p(`Boas notícias! O pedido #${n} saiu para entrega em nome de ${where}.`)}${itemsHtml(o)}`,
      whatsapp: `Seu pedido #${n} saiu para entrega.`,
    };
  }

  if (event === "delivered") {
    const where = `${esc(o.shipRecipient)} (${esc(o.shipCity)}/${esc(o.shipState)})`;
    return {
      type: "order_delivered",
      title: `Pedido #${n} entregue`,
      body: `O pedido foi entregue em nome de ${o.shipRecipient} (${o.shipCity}/${o.shipState}). Esperamos que você ame!`,
      emailSubject: `Pedido #${n} entregue — Essência`,
      emailTitle: `Seu pedido #${n} foi entregue`,
      emailBody: `${p(`Seu pedido #${n} foi entregue em nome de ${where}. Esperamos que você ame!`)}${itemsHtml(o)}`,
      whatsapp: `Seu pedido #${n} foi entregue. Obrigado por comprar na Essência!`,
    };
  }

  // canceled
  return {
    type: "order_canceled",
    title: `Pedido #${n} cancelado`,
    body: wasPaid
      ? "O pedido foi cancelado. Como o pagamento já havia sido confirmado, o estorno será feito pelo meio de pagamento utilizado."
      : "O pedido foi cancelado. Nenhuma cobrança será feita.",
    emailSubject: `Pedido #${n} cancelado — Essência`,
    emailTitle: `Pedido #${n} cancelado`,
    emailBody: wasPaid
      ? `${p(`O pedido #${n} foi cancelado.`)}${p(`Como o pagamento de ${total} já havia sido confirmado, o estorno será feito pelo meio de pagamento utilizado.`)}${itemsHtml(o)}`
      : `${p(`O pedido #${n} foi cancelado.`)}${p("Nenhuma cobrança será feita.")}${itemsHtml(o)}`,
    whatsapp: wasPaid
      ? `Seu pedido #${n} foi cancelado. O estorno do pagamento será processado.`
      : `Seu pedido #${n} foi cancelado. Nenhuma cobrança será feita.`,
  };
}

// ───────────── Entrega dos avisos ─────────────

async function notify(orderId: string, event: NotifyEvent): Promise<void> {
  try {
    const order = await loadOrder(orderId);
    if (!order) return;
    const copy = buildCopy(event, order);

    // 1) Aviso no site: sempre registrado (histórico do pedido na conta)
    try {
      await db.insert(notifications).values({
        userId: order.userId,
        orderId: order.id,
        type: copy.type,
        title: copy.title,
        body: copy.body,
        href: `/pedido/${order.id}`,
      });
    } catch (e) {
      console.error("[notify] aviso no site:", e);
    }

    // 2) E-mail e WhatsApp do cliente: respeitam a preferência da conta
    if (order.notifyOrders) {
      await sendEmail({
        to: order.customerEmail,
        subject: copy.emailSubject,
        html: emailLayout(copy.emailTitle, order, copy.emailBody),
      });
      await sendCustomerWhatsApp({
        phone: order.customerPhone,
        name: firstNameOf(order),
        orderNumber: order.number,
        message: copy.whatsapp,
      });
    }

    // 3) WhatsApp da dona (novo pedido e pagamento aprovado)
    if (copy.owner) await sendOwnerWhatsApp(copy.owner);
  } catch (e) {
    console.error(`[notify] ${event}:`, e);
  }
}

// Pedido criado: aviso no site + e-mail com instruções de pagamento + WhatsApp
export const notifyOrderCreated = (orderId: string) => notify(orderId, "created");

// Pagamento aprovado (webhook, sync do admin, cartão aprovado na hora ou admin)
export const notifyPaymentApproved = (orderId: string) => notify(orderId, "paid");

// Pedido marcado como enviado no painel
export const notifyOrderShipped = (orderId: string) => notify(orderId, "shipped");

// Pedido marcado como entregue no painel
export const notifyOrderDelivered = (orderId: string) =>
  notify(orderId, "delivered");

// Pedido cancelado (no painel ou pelo Mercado Pago: recusado, expirado, estorno)
export const notifyOrderCanceled = (orderId: string) =>
  notify(orderId, "canceled");
