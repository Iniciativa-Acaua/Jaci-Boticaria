// Utilitários puros de cartão de crédito (usados no navegador e no servidor).

export const onlyDigits = (value: string) => value.replace(/\D/g, "");

// Identifica a bandeira pelo começo do número; "Cartão" quando desconhecida
export function detectCardBrand(cardNumber: string): string {
  const d = onlyDigits(cardNumber);

  // Elo antes de Visa: alguns BINs da Elo começam com 4 ou 5/6
  if (/^(4011|4312|4389|4514|4576|5041|5066|5069|5090|6277|6362|6363|650)/.test(d))
    return "Elo";
  if (/^(606282|3841)/.test(d)) return "Hipercard";
  if (/^3[47]/.test(d)) return "American Express";
  if (/^5[1-5]/.test(d)) return "Mastercard";
  if (d.length >= 4) {
    const prefix = Number(d.slice(0, 4));
    if (prefix >= 2221 && prefix <= 2720) return "Mastercard";
  }
  if (/^4/.test(d)) return "Visa";
  return "Cartão";
}

// Algoritmo de Luhn: valida o dígito verificador do número do cartão
export function luhnValid(cardNumber: string): boolean {
  const digits = onlyDigits(cardNumber);
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

// "4111111111111111" -> "4111 1111 1111 1111" (máximo de 19 dígitos)
export const formatCardNumber = (value: string) =>
  onlyDigits(value)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

// "1229" -> "12/29"
export const formatExpiry = (value: string) => {
  const d = onlyDigits(value).slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
};

// "12/29" -> { month: 12, year: 2029 }; null se o formato for inválido
export function expiryParts(expiry: string): { month: number; year: number } | null {
  const d = onlyDigits(expiry);
  if (d.length !== 4 && d.length !== 6) return null;

  const month = Number(d.slice(0, 2));
  const year = d.length === 4 ? 2000 + Number(d.slice(2)) : Number(d.slice(2));
  if (month < 1 || month > 12) return null;
  return { month, year };
}

// Válido até o último dia do mês informado
export function validExpiry(expiry: string, now = new Date()): boolean {
  const parts = expiryParts(expiry);
  if (!parts) return false;
  if (parts.year > now.getFullYear() + 30) return false;

  const current = now.getFullYear() * 12 + now.getMonth();
  const given = parts.year * 12 + (parts.month - 1);
  return given >= current;
}

// Bandeira exibida (nosso nome) -> payment_method_id do Mercado Pago
const MP_METHOD_BY_BRAND: Record<string, string> = {
  Visa: "visa",
  Mastercard: "master",
  Elo: "elo",
  Hipercard: "hipercard",
  "American Express": "amex",
};

// payment_method_id do Mercado Pago -> nome exibido da bandeira (null se desconhecido)
export function mercadoPagoBrand(methodId: string | null | undefined): string | null {
  switch (methodId) {
    case "visa":
      return "Visa";
    case "master":
      return "Mastercard";
    case "elo":
    case "debelo":
      return "Elo";
    case "hipercard":
      return "Hipercard";
    case "amex":
      return "American Express";
    default:
      return null;
  }
}

// Nome exibido da bandeira -> payment_method_id do Mercado Pago (fallback local)
export function mercadoPagoMethodId(brand: string): string | null {
  return MP_METHOD_BY_BRAND[brand] ?? null;
}

export type CardFields = {
  number: string;
  holderName: string;
  expiry: string;
  cvv: string;
};

// Devolve a primeira mensagem de erro, ou null se o cartão for válido
export function validateCard(card: CardFields): string | null {
  const number = onlyDigits(card.number);
  if (!luhnValid(number)) return "Número do cartão inválido";
  if (card.holderName.trim().length < 2) return "Informe o nome impresso no cartão";
  if (!expiryParts(card.expiry)) return "Validade inválida (use o formato MM/AA)";
  if (!validExpiry(card.expiry)) return "Cartão expirado";
  if (!/^\d{3,4}$/.test(card.cvv.trim())) return "CVV inválido";
  return null;
}
