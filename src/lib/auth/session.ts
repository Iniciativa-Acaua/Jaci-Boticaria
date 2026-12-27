import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

// Sessões no servidor: o cookie guarda um token aleatório e o banco guarda só o
// sha256 dele (um vazamento do banco não permite forjar cookies).

const COOKIE = "essencia_session";
const DURATION_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias

// sha256 do token; é o id da sessão na tabela `sessions`
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/**
 * Cria a sessão do usuário: gera um token de 32 bytes, grava o hash no banco e
 * envia o token no cookie. Efeito colateral: define o cookie da resposta.
 */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DURATION_MS);

  await db.insert(sessions).values({ id: hash(token), userId, expiresAt });

  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // o JavaScript do navegador não enxerga o cookie
    sameSite: "lax", // protege contra CSRF em requisições de outros sites
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

// Encerra a sessão atual: remove a linha do banco (se houver token) e apaga o cookie.
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hash(token)));
  jar.delete(COOKIE);
}

// Encerra as sessões de um usuário (todas, ou todas menos uma).
// Usado, por exemplo, ao trocar a senha ou bloquear a conta.
export async function destroyUserSessions(userId: string, exceptSessionId?: string) {
  await db
    .delete(sessions)
    .where(
      exceptSessionId
        ? and(eq(sessions.userId, userId), ne(sessions.id, exceptSessionId))
        : eq(sessions.userId, userId),
    );
}

// Identificador da sessão atual, para poupá-la ao encerrar as outras
export async function getCurrentSessionId() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? hash(token) : null;
}

// Usuário logado (ou null). O cache() evita repetir a consulta na mesma requisição.
// Sessão expirada ou de usuário bloqueado é apagada na hora e conta como deslogado.
// O status não é exposto no retorno.
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      user: {
        id: users.id,
        name: users.name,
        email: users.email,
        cpf: users.cpf,
        role: users.role,
        status: users.status,
        avatarUrl: users.avatarUrl,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, hash(token)))
    .limit(1);

  if (!row) return null;

  if (row.expiresAt < new Date() || row.user.status === "blocked") {
    await db.delete(sessions).where(eq(sessions.id, row.sessionId));
    return null;
  }

  const { status: _status, ...user } = row.user;
  return user;
});