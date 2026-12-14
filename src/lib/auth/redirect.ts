// Valida o destino pós-login (parâmetro `next`) para evitar open redirect.

/**
 * Retorna `value` somente se for um caminho interno do site; senão, `fallback`.
 * Rejeita URLs absolutas, "//host" (protocol-relative) e "/\host", que alguns
 * navegadores tratam como outro domínio.
 */
export function safeNext(value: unknown, fallback = "/") {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\")
    ? value
    : fallback;
}