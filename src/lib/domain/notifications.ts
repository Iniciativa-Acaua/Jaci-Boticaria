// Tipos de aviso exibidos na central de notificações do cliente (sino no topo).
// Usados também como tipos de evento no módulo de notificações.
export const NOTIFICATION_TYPES = [
  "order_created",
  "payment_approved",
  "order_shipped",
  "order_delivered",
  "order_canceled",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
