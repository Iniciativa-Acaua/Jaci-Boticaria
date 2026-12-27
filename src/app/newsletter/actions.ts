"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { TOO_MANY, clientIp, rateLimit } from "@/lib/security/rate-limit";

export type NewsletterResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(160, "E-mail longo demais")
  .email("Informe um e-mail válido");

const SUCCESS = "Inscrição confirmada! Você receberá nossas novidades.";

export async function subscribeNewsletterAction(
  email: unknown,
): Promise<NewsletterResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Informe um e-mail válido",
    };
  }

  if (!(await rateLimit(`newsletter:${await clientIp()}`, 5, 60 * 60))) {
    return { ok: false, error: TOO_MANY };
  }

  try {
    await db
      .insert(newsletterSubscribers)
      .values({ email: parsed.data })
      .onConflictDoNothing({ target: newsletterSubscribers.email });
  } catch (e) {
    console.error("[newsletter] falha ao salvar inscrição:", e);
    return { ok: false, error: "Não foi possível salvar agora. Tente novamente." };
  }

  revalidatePath("/admin/newsletter");
  return { ok: true, message: SUCCESS };
}
