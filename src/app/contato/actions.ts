"use server";

import { and, count, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { contactSchema } from "@/lib/validators/contact";
import { TOO_MANY, clientIp, rateLimit } from "@/lib/security/rate-limit";

// Server action do formulário de contato (/contato): valida, limita abuso e grava a mensagem.

// Valores digitados no formulário.
export type ContactFields = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

// Estado devolvido ao formulário (useActionState): erro, sucesso e os campos para repreencher.
export type ContactState = {
  error?: string;
  success?: string;
  fields?: ContactFields; // devolve o que foi digitado quando há erro
};

// Lê um campo do FormData sempre como string (vazia se ausente).
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

const SUCCESS = "Mensagem enviada! Respondemos em até 1 dia útil.";

/**
 * Recebe o estado anterior e o FormData do formulário; devolve o novo ContactState.
 * Pode ser chamada por visitantes anônimos; se houver sessão, vincula a mensagem ao usuário.
 */
export async function submitContactAction(
  _prev: ContactState,
  fd: FormData,
): Promise<ContactState> {
  // Honeypot: campo escondido que pessoas não veem nem preenchem, robôs sim.
  // Se vier preenchido, finge sucesso sem gravar nada (não dá pista ao robô).
  if (text(fd, "website")) return { success: SUCCESS };

  const fields: ContactFields = {
    name: text(fd, "name"),
    email: text(fd, "email"),
    phone: text(fd, "phone"),
    subject: text(fd, "subject"),
    message: text(fd, "message"),
  };

  // Validação com zod; devolve só a primeira mensagem de erro, mantendo os campos digitados.
  const parsed = contactSchema.safeParse(fields);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos", fields };
  }
  const data = parsed.data;

  // Limite de abuso: no máximo 3 mensagens a cada 15 minutos por e-mail
  // (conta as já gravadas na janela).
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const [recent] = await db
    .select({ value: count() })
    .from(contactMessages)
    .where(and(eq(contactMessages.email, data.email), gt(contactMessages.createdAt, since)));

  if (recent.value >= 3) {
    return {
      error: "Você enviou várias mensagens em pouco tempo. Aguarde alguns minutos.",
      fields,
    };
  }

  // Limite também por IP (trocar o e-mail não contorna)
  if (!(await rateLimit(`contato:${await clientIp()}`, 5, 15 * 60))) {
    return { error: TOO_MANY, fields };
  }

  // Usuário é opcional: visitantes sem login gravam com userId nulo.
  const user = await getCurrentUser();

  // Falha ao gravar: registra no servidor e devolve mensagem genérica ao usuário.
  try {
    await db.insert(contactMessages).values({ ...data, userId: user?.id ?? null });
  } catch (e) {
    console.error(e);
    return { error: "Não foi possível enviar sua mensagem. Tente de novo.", fields };
  }

  // Atualiza a caixa de entrada do admin com a nova mensagem.
  revalidatePath("/admin/mensagens");
  return { success: SUCCESS };
}