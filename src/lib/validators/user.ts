import { z } from "zod";
import { isValidCpf, onlyCpfDigits } from "@/lib/domain/cpf";
import { isValidPhone } from "@/lib/domain/phone";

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

const PHONE_CHARS = /^[0-9()+\-\s]*$/;

// Telefone opcional: só dígitos e símbolos comuns; vazio vira null
export const phoneRule = z
  .string()
  .trim()
  .max(20, "Telefone longo demais")
  .regex(PHONE_CHARS, "Telefone inválido")
  .refine((v) => v === "" || isValidPhone(v), "Telefone inválido: inclua o DDD")
  .transform((v) => v || null);

// Telefone obrigatório (cadastro), com DDD
export const requiredPhoneRule = z
  .string()
  .trim()
  .min(1, "Informe seu telefone com DDD")
  .max(20, "Telefone longo demais")
  .regex(PHONE_CHARS, "Telefone inválido")
  .refine(isValidPhone, "Telefone inválido: inclua o DDD");

// CPF opcional (perfil): vazio vira null; guardado só com dígitos
export const cpfRule = z
  .string()
  .trim()
  .transform(onlyCpfDigits)
  .refine((v) => v === "" || isValidCpf(v), "CPF inválido")
  .transform((v) => v || null);

// CPF obrigatório (cadastro); guardado só com dígitos
export const requiredCpfRule = z
  .string()
  .trim()
  .transform(onlyCpfDigits)
  .refine((v) => v.length > 0, "Informe seu CPF")
  .refine(isValidCpf, "CPF inválido");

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
  cpf: cpfRule,
});
