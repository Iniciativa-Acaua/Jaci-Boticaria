import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, users } from "@/db/schema";
import {
  PAYMENT_METHOD_LABELS,
  type OrderStatus,
  type PaymentMeta,
  type PaymentMethodId,
} from "@/lib/domain/checkout";
import { getAppUrl } from "@/lib/utils/app-url";
import { formatDate, formatDateTime, formatPrice } from "@/lib/utils/format";
import { sendEmail } from "./email";
import { sendOwnerWhatsApp } from "./whatsapp";

// Eventos de pedido: e-mail para o cliente (Resend) + WhatsApp para a loja.
// Todas as funções engolem erros: notificação nunca desfaz um pedido.

type NotifyItem = { name: string; quantity: number; unitPrice: number };

type OrderForNotify = {
  id: string;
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
  items: NotifyItem[];
};

async function loadOrder(orderId: string): Promise<OrderForNotify | null> {
  const [row] = await db
    .select({
      order: orders,
      customerName: users.name,
      customerEmail: users.email,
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
    items,
  };
}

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

  if (order.status === "paid") {
    return box("<p style=\"margin:0;\">Pagamento confirmado! Já estamos preparando seu pedido.</p>");
  }
  if (order.status === "shipped" || order.status === "delivered") {
    return "";
  }
  if (order.status === "canceled") {
    return box("<p style=\"margin:0;\">Este pedido foi cancelado.</p>");
  }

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

// ───────────── Eventos ─────────────

// Pedido criado: e-mail de confirmação (com instruções de pagamento) + WhatsApp de novo pedido
export async function notifyOrderCreated(orderId: string): Promise<void> {
  try {
    const order = await loadOrder(orderId);
    if (!order) return;
    const firstName = order.customerName.split(" ")[0];
    const html = emailLayout(
      `Recebemos seu pedido #${order.number}`,
      order,
      `<p style="margin:0;font-size:14px;line-height:1.5;">Olá, ${esc(firstName)}! Seu pedido foi registrado com sucesso.</p>
       ${paymentInstructionsHtml(order)}
       ${itemsHtml(order)}`,
    );
    await sendEmail({
      to: order.customerEmail,
      subject: `Pedido #${order.number} recebido — Essência`,
      html,
    });
    await sendOwnerWhatsApp(ownerNewOrderText(order));
  } catch (e) {
    console.error("[notify] notifyOrderCreated:", e);
  }
}

// Pagamento aprovado (webhook, sync do admin ou cartão aprovado na hora)
export async function notifyPaymentApproved(orderId: string): Promise<void> {
  try {
    const order = await loadOrder(orderId);
    if (!order) return;
    const html = emailLayout(
      `Pagamento aprovado — pedido #${order.number}`,
      order,
      `<p style="margin:0;font-size:14px;line-height:1.5;">Seu pagamento de ${formatPrice(order.total)} foi confirmado! O pedido #${order.number} já está sendo preparado.</p>
       ${itemsHtml(order)}`,
    );
    await sendEmail({
      to: order.customerEmail,
      subject: `Pagamento aprovado — Pedido #${order.number} — Essência`,
      html,
    });
    await sendOwnerWhatsApp(ownerPaidText(order));
  } catch (e) {
    console.error("[notify] notifyPaymentApproved:", e);
  }
}

// Pedido marcado como enviado no painel
export async function notifyOrderShipped(orderId: string): Promise<void> {
  try {
    const order = await loadOrder(orderId);
    if (!order) return;
    const html = emailLayout(
      `Seu pedido #${order.number} foi enviado`,
      order,
      `<p style="margin:0;font-size:14px;line-height:1.5;">Boas notícias! O pedido #${order.number} saiu para entrega em nome de ${esc(order.shipRecipient)} (${esc(order.shipCity)}/${esc(order.shipState)}).</p>
       ${itemsHtml(order)}`,
    );
    await sendEmail({
      to: order.customerEmail,
      subject: `Pedido #${order.number} enviado — Essência`,
      html,
    });
  } catch (e) {
    console.error("[notify] notifyOrderShipped:", e);
  }
}
