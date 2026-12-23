import "server-only";

// Envio de e-mail transacional via API HTTP do Resend (sem SDK).
// Sem RESEND_API_KEY o envio é ignorado (útil em desenvolvimento).

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[email] RESEND_API_KEY ausente; e-mail ignorado:", input.subject);
    }
    return;
  }

  const from =
    process.env.EMAIL_FROM?.trim() || "Essência <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(
        "[email] Resend falhou:",
        res.status,
        (await res.text()).slice(0, 300),
      );
    }
  } catch (e) {
    console.error("[email] erro ao enviar:", e);
  }
}
