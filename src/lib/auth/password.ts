import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

// Hash de senhas com scrypt (nativo do Node) e comparação em tempo constante.

/**
 * Gera o hash scrypt (64 bytes) de uma senha.
 * Guarda "sal:hash" em hex; o sal é aleatório e diferente para cada senha
 */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

/**
 * Confere a senha contra o valor guardado ("sal:hash"). Retorna false se o
 * formato for inválido.
 */
export async function verifyPassword(password: string, stored: string) {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex) return false;

  // O tamanho da chave derivada segue o do hash guardado
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);

  // timingSafeEqual evita ataques de temporização (e exige buffers de mesmo tamanho)
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}