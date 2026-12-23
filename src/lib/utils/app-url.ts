// URL pública do site (usada em webhooks, e-mails e links de pedido).
// Em produção defina NEXT_PUBLIC_APP_URL (ex.: https://essencia.com.br).
export function getAppUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL;
  const url = raw?.trim().replace(/\/+$/, "");
  return url || null;
}
