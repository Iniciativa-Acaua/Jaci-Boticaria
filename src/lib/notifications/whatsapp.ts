import "server-only";

// Avisos de pedido no WhatsApp.
// - Dona: "callmebot" (grátis; basta autorizar e ter a api key) ou "meta" (Cloud API oficial).
// - Cliente: sempre pela Cloud API oficial da Meta (mensagem iniciada pela
//   loja exige template aprovado). Sem credenciais da Meta o envio é ignorado.
// Sem provedor configurado o envio é ignorado.

type WhatsAppProvider = "callmebot" | "meta" | "none";

function resolveProvider(): WhatsAppProvider {
  const forced = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  if (forced === "callmebot" || forced === "meta") return forced;
  if (forced === "none" || forced === "off") return "none";
  if (process.env.CALLMEBOT_API_KEY?.trim()) return "callmebot";
  if (
    process.env.WHATSAPP_TOKEN?.trim() &&
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  ) {
    return "meta";
  }
  return "none";
}

// Credenciais da Cloud API da Meta (usadas para mensagens a clientes)
function metaCreds(): { token: string; phoneId: string } | null {
  const forced = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  if (forced === "none" || forced === "off") return null;
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  return token && phoneId ? { token, phoneId } : null;
}

async function postMetaMessage(
  creds: { token: string; phoneId: string },
  payload: Record<string, unknown>,
  logLabel: string,
): Promise<void> {
  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(creds.phoneId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${creds.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) {
      console.error(
        `[whatsapp] Meta (${logLabel}) falhou:`,
        res.status,
        (await res.text()).slice(0, 300),
      );
    }
  } catch (e) {
    console.error(`[whatsapp] erro ao enviar (${logLabel}):`, e);
  }
}

// Número brasileiro no formato da Meta: só dígitos, com o 55 na frente
function toMetaNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith("55")) {
    return digits;
  }
  return null;
}

export async function sendOwnerWhatsApp(text: string): Promise<void> {
  const to = process.env.WHATSAPP_OWNER_PHONE?.trim();
  const provider = resolveProvider();
  if (!to || provider === "none") {
    if (process.env.NODE_ENV !== "production") {
      console.info("[whatsapp] desativado (WHATSAPP_OWNER_PHONE/provedor ausentes).");
    }
    return;
  }

  if (provider === "callmebot") {
    const apiKey = process.env.CALLMEBOT_API_KEY?.trim();
    if (!apiKey) {
      console.warn("[whatsapp] CALLMEBOT_API_KEY ausente");
      return;
    }
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(to)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        console.error(
          "[whatsapp] CallMeBot falhou:",
          res.status,
          (await res.text()).slice(0, 200),
        );
      }
    } catch (e) {
      console.error("[whatsapp] erro ao enviar:", e);
    }
    return;
  }

  // Meta WhatsApp Cloud API: mensagem iniciada pela empresa exige template aprovado
  const creds = metaCreds();
  if (!creds) {
    console.warn("[whatsapp] WHATSAPP_TOKEN/WHATSAPP_PHONE_NUMBER_ID ausentes");
    return;
  }
  const templateName =
    process.env.WHATSAPP_TEMPLATE_NAME?.trim() || "novo_pedido";
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "pt_BR";
  // Parâmetros de template da Meta não podem ter quebras de linha
  const parameter = text.replace(/\s*\n+\s*/g, " | ").slice(0, 1000);

  await postMetaMessage(
    creds,
    {
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: templateLang },
        components: [
          { type: "body", parameters: [{ type: "text", text: parameter }] },
        ],
      },
    },
    "dona",
  );
}

// Aviso de pedido para o WhatsApp do CLIENTE (Cloud API oficial da Meta).
// Template (padrão "atualizacao_pedido", 3 variáveis no corpo):
// "Olá, {{1}}! Atualização do seu pedido #{{2}} na Essência: {{3}}"
export async function sendCustomerWhatsApp(input: {
  phone: string | null;
  name: string;
  orderNumber: number;
  message: string;
}): Promise<void> {
  const creds = metaCreds();
  if (!creds) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[whatsapp] aviso ao cliente ignorado (Meta não configurado).");
    }
    return;
  }
  if (!input.phone) return;

  const to = toMetaNumber(input.phone);
  if (!to) {
    console.warn("[whatsapp] telefone do cliente inválido; aviso não enviado.");
    return;
  }

  const templateName =
    process.env.WHATSAPP_CLIENT_TEMPLATE_NAME?.trim() || "atualizacao_pedido";
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "pt_BR";
  const oneLine = (s: string) => s.replace(/\s*\n+\s*/g, " ").trim();

  await postMetaMessage(
    creds,
    {
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: templateLang },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: oneLine(input.name).slice(0, 60) },
              { type: "text", text: String(input.orderNumber) },
              { type: "text", text: oneLine(input.message).slice(0, 500) },
            ],
          },
        ],
      },
    },
    "cliente",
  );
}
