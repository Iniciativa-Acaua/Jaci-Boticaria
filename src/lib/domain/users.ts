export type UserRole = "customer" | "admin";
export type UserStatus = "active" | "blocked";

export const ROLE_META: Record<UserRole, { label: string; className: string }> = {
  admin: { label: "Administrador", className: "bg-rose/15 text-rose" },
  customer: { label: "Usuário", className: "bg-ink/10 text-ink/70" },
};

export const USER_STATUS_META: Record<
  UserStatus,
  { label: string; className: string; dot: string }
> = {
  active: { label: "Ativo", className: "bg-green-50 text-green-700", dot: "bg-green-500" },
  blocked: { label: "Bloqueado", className: "bg-red-50 text-red-700", dot: "bg-red-500" },
};

// Dados que vão do servidor para os componentes do navegador
export type UserDTO = {
  id: string;
  number: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  avatarUrl: string | null;
  createdAt: string; // ISO
  ordersCount: number;
  isSelf: boolean; // é a conta de quem está olhando
};