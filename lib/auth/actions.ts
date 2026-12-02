"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { safeNext } from "./redirect";
import { createSession, destroySession } from "./session";

export type AuthState = {
  error?: string;
  fields?: { name?: string; email?: string };
};

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome"),
    email: z.string().trim().toLowerCase().email("E-mail inválido"),
    password: z
      .string()
      .min(8, "A senha precisa ter ao menos 8 caracteres")
      .max(128, "A senha é longa demais"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "As senhas não conferem",
    path: ["confirm"],
  });

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const raw = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    password: text(formData, "password"),
    confirm: text(formData, "confirm"),
  };
  const fields = { name: raw.name, email: raw.email };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos", fields };
  }
  const { name, email, password } = parsed.data;

  let userId: string;
  try {
    const [created] = await db
      .insert(users)
      .values({ name, email, passwordHash: await hashPassword(password) })
      .returning({ id: users.id });
    userId = created.id;
  } catch (e) {
    if (pgCode(e) === "23505") {
      return { error: "Já existe uma conta com esse e-mail", fields };
    }
    console.error(e);
    return { error: "Não foi possível criar a conta. Tente de novo.", fields };
  }

  await createSession(userId);
  redirect(safeNext(formData.get("next")));
}

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = text(formData, "email").trim().toLowerCase();
  const password = text(formData, "password");
  const fields = { email };

  if (!email || !password) {
    return { error: "Informe e-mail e senha", fields };
  }

  const [user] = await db
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
      role: users.role,
      status: users.status,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  // Mesmo sem usuário, gasta o mesmo tempo, para não revelar quais e-mails existem
  const valid = user?.passwordHash
    ? await verifyPassword(password, user.passwordHash)
    : (await hashPassword(password), false);

  if (!user || !valid) {
    return { error: "E-mail ou senha incorretos", fields };
  }
  if (user.status === "blocked") {
    return {
      error: "Esta conta está bloqueada. Entre em contato com o suporte.",
      fields,
    };
  }

  await createSession(user.id);
  redirect(
    safeNext(
      formData.get("next"),
      user.role === "admin" ? "/admin/produtos/novo" : "/",
    ),
  );
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}