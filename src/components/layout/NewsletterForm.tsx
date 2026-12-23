"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useState } from "react";
import { subscribeNewsletterAction } from "@/app/newsletter/actions";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) {
    return (
      <p className="text-sm text-rose">
        Obrigado! Você receberá nossas novidades.
      </p>
    );
  }

  return (
    <div className="space-y-1.5">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setError(null);
          setBusy(true);
          const res = await subscribeNewsletterAction(email);
          setBusy(false);
          if (!res.ok) {
            setError(res.error);
            return;
          }
          setSent(true);
        }}
        className="flex items-center rounded-full bg-cream py-1 pl-4 pr-1 text-ink"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Seu e-mail"
          aria-label="Seu e-mail"
          maxLength={160}
          autoComplete="email"
          className="w-full bg-transparent text-sm outline-none placeholder:text-ink/50"
        />
        <button
          type="submit"
          disabled={busy}
          aria-label="Cadastrar e-mail"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <ArrowRight size={18} />
          )}
        </button>
      </form>
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
