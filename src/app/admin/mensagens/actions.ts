"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { isUuid } from "@/lib/admin-queries";
import { getCurrentUser } from "@/lib/auth/session";

export type ActionResult = { ok: true } | { ok: false; error: string };

async function isAdmin() {
  const user = await getCurrentUser();
  return user?.role === "admin";
}

export async function setMessageRead(id: string, read: boolean): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: "Você não tem permissão para fazer isso" };
  if (!isUuid(id)) return { ok: false, error: "Mensagem inválida" };

  await db.update(contactMessages).set({ isRead: read }).where(eq(contactMessages.id, id));
  revalidatePath("/admin/mensagens");
  return { ok: true };
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  if (!(await isAdmin())) return { ok: false, error: "Você não tem permissão para fazer isso" };
  if (!isUuid(id)) return { ok: false, error: "Mensagem inválida" };

  await db.delete(contactMessages).where(eq(contactMessages.id, id));
  revalidatePath("/admin/mensagens");
  return { ok: true };
}