import "server-only";

// Avisos de pedido no WhatsApp da loja.
// Provedores:
// - "callmebot": API simples do CallMeBot (basta a dona autorizar e ter a api key);
// - "meta": WhatsApp Cloud API oficial (número + token + template aprovado).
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

export async function sendOwnerWhatsApp(text: string): Promise<void> {
  const to = process.env.WHATSAPP_OWNER_PHONE?.trim();
  const provider = resolveProvider();
  if (!to || provider === "none") {
    if (process.env.NODE_ENV !== "production") {
      console.info("[whatsapp] desativado (WHATSAPP_OWNER_PHONE/provedor ausentes).");
    }
    return;
  }

  try {
    if (provider === "callmebot") {
      const apiKey = process.env.CALLMEBOT_API_KEY?.trim();
      if (!apiKey) {
        console.warn("[whatsapp] CALLMEBOT_API_KEY ausente");
        return;
      }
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
      return;
    }

    // Meta WhatsApp Cloud API: mensagem iniciada pela empresa exige template aprovado
    const token = process.env.WHATSAPP_TOKEN?.trim();
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
    if (!token || !phoneId) {
      console.warn("[whatsapp] WHATSAPP_TOKEN/WHATSAPP_PHONE_NUMBER_ID ausentes");
      return;
    }
    const templateName =
      process.env.WHATSAPP_TEMPLATE_NAME?.trim() || "novo_pedido";
    const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "pt_BR";
    // Parâmetros de template da Meta não podem ter quebras de linha
    const parameter = text.replace(/\s*\n+\s*/g, " | ").slice(0, 1000);

    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: templateLang },
            components: [
              {
                type: "body",
                parameters: [{ type: "text", text: parameter }],
              },
            ],
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) {
      console.error(
        "[whatsapp] Meta falhou:",
        res.status,
        (await res.text()).slice(0, 300),
      );
    }
  } catch (e) {
    console.error("[whatsapp] erro ao enviar:", e);
  }
}
