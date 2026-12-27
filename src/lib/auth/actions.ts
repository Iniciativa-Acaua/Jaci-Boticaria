"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { TOO_MANY, clientIp, rateLimit } from "@/lib/security/rate-limit";
import { users } from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { safeNext } from "./redirect";
import { createSession, destroySession } from "./session";
import { requiredCpfRule, requiredPhoneRule } from "@/lib/validators/user";

// Server actions de cadastro, login e logout.

// Estado devolvido ao formulário (useActionState): mensagem de erro e os campos
// digitados para repreencher o form (nunca inclui senha).
export type AuthState = {
  error?: string;
  fields?: { name?: string; email?: string; phone?: string; cpf?: string };
};

// Validação do cadastro: e-mail normalizado (trim + minúsculas), telefone com DDD,
// CPF válido e senha de 8 a 128 caracteres (o teto evita custo excessivo no scrypt);
// a confirmação deve ser igual.
const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome"),
    email: z.string().trim().toLowerCase().email("E-mail inválido"),
    phone: requiredPhoneRule,
    cpf: requiredCpfRule,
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

// Lê um campo do FormData como string (vazio se ausente ou se for arquivo).
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "");

// Extrai o código de erro do Postgres (o Drizzle pode embrulhar o erro em `cause`).
function pgCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err?.code ?? err?.cause?.code;
}

// Nome da restrição violada (ex.: "users_cpf_unique"), para saber qual campo repetiu.
function pgConstraint(e: unknown) {
  const err = e as { constraint?: string; cause?: { constraint?: string } };
  return err?.constraint ?? err?.cause?.constraint ?? "";
}

/**
 * Cria a conta de cliente, abre a sessão e redireciona para `next` (validado
 * por safeNext). Em caso de erro, devolve a mensagem e os campos digitados.
 */
export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const raw = {
    name: text(formData, "name"),
    email: text(formData, "email"),
    phone: text(formData, "phone"),
    cpf: text(formData, "cpf"),
    password: text(formData, "password"),
    confirm: text(formData, "confirm"),
  };
  const fields = {
    name: raw.name,
    email: raw.email,
    phone: raw.phone,
    cpf: raw.cpf,
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos", fields };
  }
  const { name, email, phone, cpf, password } = parsed.data;

  if (!(await rateLimit(`cadastro:${await clientIp()}`, 10, 60 * 60))) {
    return { error: TOO_MANY, fields };
  }

  let userId: string;
  try {
    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        phone,
        cpf,
        passwordHash: await hashPassword(password),
      })
      .returning({ id: users.id });
    userId = created.id;
  } catch (e) {
    // 23505 = violação de unicidade: e-mail ou CPF já cadastrado
    if (pgCode(e) === "23505") {
      return {
        error: pgConstraint(e).includes("cpf")
          ? "Já existe uma conta com esse CPF"
          : "Já existe uma conta com esse e-mail",
        fields,
      };
    }
    console.error(e);
    return { error: "Não foi possível criar a conta. Tente de novo.", fields };
  }

  await createSession(userId);
  redirect(safeNext(formData.get("next")));
}

/**
 * Autentica por e-mail e senha. Contas bloqueadas não entram. Após o login,
 * admin vai para o painel por padrão; os demais para a home (ou para `next`).
 */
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

  // Freia tentativa de adivinhar senhas (por IP e por conta)
  const ip = await clientIp();
  if (
    !(await rateLimit(`login-ip:${ip}`, 30, 15 * 60)) ||
    !(await rateLimit(`login:${email}:${ip}`, 8, 15 * 60)) ||
    !(await rateLimit(`login-email:${email}`, 40, 15 * 60))
  ) {
    return { error: TOO_MANY, fields };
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
  // (mitiga enumeração de contas por temporização)
  const valid = user?.passwordHash
    ? await verifyPassword(password, user.passwordHash)
    : (await hashPassword(password), false);

  if (!user || !valid) {
    return { error: "E-mail ou senha incorretos", fields };
  }
  // A checagem de bloqueio vem depois da senha, para não revelar o estado da conta
  // a quem não a conhece
  if (user.status === "blocked") {
    return {
      error: "Esta conta está bloqueada. Entre em contato com o suporte.",
      fields,
    };
  }

  await createSession(user.id);
  redirect(
    safeNext(formData.get("next"), user.role === "admin" ? "/admin" : "/"),
  );
}

// Encerra a sessão atual (apaga no banco e o cookie) e volta para a home.
export async function logoutAction() {
  await destroySession();
  redirect("/");
}