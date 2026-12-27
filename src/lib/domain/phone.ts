// Utilitários puros de telefone brasileiro (usados no navegador e no servidor).

export const onlyPhoneDigits = (value: string) => value.replace(/\D/g, "");

// Formata enquanto o usuário digita: "(84) 99999-9999" (ou fixo "(84) 9999-9999")
export function formatPhone(value: string): string {
  const d = onlyPhoneDigits(value).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// Telefone brasileiro com DDD: 10 dígitos (fixo) ou 11 (celular)
export function isValidPhone(value: string): boolean {
  const d = onlyPhoneDigits(value);
  if (d.length !== 10 && d.length !== 11) return false;
  const ddd = Number(d.slice(0, 2));
  return ddd >= 11 && ddd <= 99;
}
