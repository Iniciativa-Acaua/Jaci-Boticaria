// Utilitários puros de CPF (usados no navegador e no servidor).

export const onlyCpfDigits = (value: string) => value.replace(/\D/g, "");

// Valida os dois dígitos verificadores e rejeita sequências repetidas (111.111.111-11)
export function isValidCpf(value: string): boolean {
  const d = onlyCpfDigits(value);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;

  const checkDigit = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i++) {
      sum += Number(d[i]) * (length + 1 - i);
    }
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  return checkDigit(9) === Number(d[9]) && checkDigit(10) === Number(d[10]);
}

// "12345678909" -> "123.456.789-09"
export function formatCpf(value: string): string {
  const d = onlyCpfDigits(value).slice(0, 11);
  let out = d;
  if (d.length > 3) out = `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length > 6) out = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  if (d.length > 9) out = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  return out;
}
