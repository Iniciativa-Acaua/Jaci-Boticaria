import { z } from "zod";
import { SUBJECTS } from "@/lib/domain/contact";

// Esquema zod do formulário de contato (assunto restrito à lista de SUBJECTS).
// Telefone é opcional: vazio vira null.
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(80, "O nome é longo demais"),
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  phone: z
    .string()
    .trim()
    .max(20, "Telefone longo demais")
    .regex(/^[0-9()+\-\s]*$/, "Telefone inválido")
    .transform((v) => v || null),
  subject: z.enum(SUBJECTS, "Escolha o assunto"),
  message: z
    .string()
    .trim()
    .min(10, "Escreva uma mensagem com pelo menos 10 caracteres")
    .max(2000, "A mensagem pode ter até 2000 caracteres"),
});