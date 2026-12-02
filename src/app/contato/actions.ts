"use server";

import { and, count, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { contactSchema } from "@/lib/validators/contact";

export type ContactFields = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

export type ContactState = {
  error?: string;
  success?: string;
  fields?: ContactFields; // devolve o que foi digitado quando há erro
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

const SUCCESS = "Mensagem enviada! Respondemos em até 1 dia útil.";

export async function submitContactAction(
  _prev: ContactState,
  fd: FormData,
): Promise<ContactState> {
  // Campo escondido: pessoas não veem nem preenchem, robôs sim
  if (text(fd, "website")) return { success: SUCCESS };

  const fields: ContactFields = {
    name: text(fd, "name"),
    email: text(fd, "email"),
    phone: text(fd, "phone"),
    subject: text(fd, "subject"),
    message: text(fd, "message"),
  };

  const parsed = contactSchema.safeParse(fields);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos", fields };
  }
  const data = parsed.data;

  // No máximo 3 mensagens a cada 15 minutos por e-mail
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

  const user = await getCurrentUser();

  try {
    await db.insert(contactMessages).values({ ...data, userId: user?.id ?? null });
  } catch (e) {
    console.error(e);
    return { error: "Não foi possível enviar sua mensagem. Tente de novo.", fields };
  }

  revalidatePath("/admin/mensagens");
  return { success: SUCCESS };
}