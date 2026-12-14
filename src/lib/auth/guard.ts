import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./session";

// Guardas de acesso: exigem login (e papel de admin) e redirecionam quando não atendem.

/**
 * Use no começo de qualquer consulta ou página do painel.
 * Sem login vai para /entrar; logado sem papel admin vai para a home.
 * Retorna o usuário admin.
 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar?next=/admin/produtos");
  if (user.role !== "admin") redirect("/");
  return user;
}

/**
 * Use nas páginas da conta do cliente.
 * `next` é o caminho para voltar depois do login (codificado na query).
 */
export async function requireUser(next = "/conta") {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return user;
}