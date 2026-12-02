import { z } from "zod";

export const passwordRule = z
  .string()
  .min(8, "A senha precisa ter ao menos 8 caracteres")
  .max(128, "A senha é longa demais");

const nameRule = z
  .string()
  .trim()
  .min(2, "Informe o nome")
  .max(80, "O nome é longo demais");

const emailRule = z.string().trim().toLowerCase().email("E-mail inválido");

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

// Admin editando uma conta (newPassword vazio = não troca)
export const updateUserSchema = z.object({
  name: nameRule,
  email: emailRule,
  phone: phoneRule,
  role: roleRule,
  status: z.enum(["active", "blocked"]),
  newPassword: z.string().max(128).optional(),
});

// Cliente editando os próprios dados
export const profileSchema = z.object({
  name: nameRule,
  email: emailRule,
  phone: phoneRule,
});