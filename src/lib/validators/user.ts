import { z } from "zod";

// Esquemas zod de usuário: criação e edição pelo admin e edição do próprio perfil.

// Senha: 8 a 128 caracteres (o teto limita o custo do scrypt)
export const passwordRule = z
  .string()
  .min(8, "A senha precisa ter ao menos 8 caracteres")
  .max(128, "A senha é longa demais");

const nameRule = z
  .string()
  .trim()
  .min(2, "Informe o nome")
  .max(80, "O nome é longo demais");

// E-mail sempre normalizado em minúsculas, para a unicidade funcionar
const emailRule = z.string().trim().toLowerCase().email("E-mail inválido");

// Telefone opcional: só dígitos e símbolos comuns; string vazia vira null
const phoneRule = z
  .string()
  .trim()
  .max(20, "Telefone longo demais")
  .regex(/^[0-9()+\-\s]*$/, "Telefone inválido")
  .transform((v) => v || null);

const roleRule = z.enum(["customer", "admin"]);

// Admin criando uma conta
export const createUserSchema = z.object({
  name: nameRule,
  email: emailRule,
  phone: phoneRule,
  role: roleRule,
  password: passwordRule,
});

// Admin editando uma conta (newPassword vazio = não troca).
// O tamanho mínimo da nova senha, quando preenchida, deve ser checado na action.
export const updateUserSchema = z.object({
  name: nameRule,
  email: emailRule,
  phone: phoneRule,
  role: roleRule,
  status: z.enum(["active", "blocked"]),
  newPassword: z.string().max(128).optional(),
});

// Cliente editando os próprios dados (sem papel nem status, que só o admin altera)
export const profileSchema = z.object({
  name: nameRule,
  email: emailRule,
  phone: phoneRule,
});