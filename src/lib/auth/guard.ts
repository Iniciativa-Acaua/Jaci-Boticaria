import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./session";

// Use no começo de qualquer consulta ou página do painel
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar?next=/admin/produtos");
  if (user.role !== "admin") redirect("/");
  return user;
}

// Use nas páginas da conta do cliente
export async function requireUser(next = "/conta") {
  const user = await getCurrentUser();
  if (!user) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return user;
}