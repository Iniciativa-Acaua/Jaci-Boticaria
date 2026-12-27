import "server-only";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

// Limite de tentativas guardado no banco (vale para todas as instâncias na Vercel).

export const TOO_MANY = "Muitas tentativas. Aguarde alguns minutos e tente de novo.";

// IP do visitante, informado pela hospedagem
export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "desconhecido"
  );
}

// Conta uma tentativa e devolve false quando passou de `max` dentro da janela.
// Se o banco falhar (ex.: migração ainda não aplicada), libera e registra o erro.
export async function rateLimit(key: string, max: number, windowSeconds: number) {
  try {
    const resetAt = new Date(Date.now() + windowSeconds * 1000);
    const [row] = await db
      .insert(rateLimits)
      .values({ key, count: 1, resetAt })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
          resetAt: sql`case when ${rateLimits.resetAt} < now() then excluded.reset_at else ${rateLimits.resetAt} end`,
        },
      })
      .returning({ count: rateLimits.count });
    return row.count <= max;
  } catch (e) {
    console.error("[rate-limit] falha ao contar tentativa:", e);
    return true;
  }
}
