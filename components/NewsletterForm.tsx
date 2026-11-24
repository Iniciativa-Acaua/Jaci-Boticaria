"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";

export default function NewsletterForm() {
  const [sent, setSent] = useState(false);

  // Por enquanto só confirma na tela; salvar o e-mail fica para depois
  return sent ? (
    <p className="text-sm text-rose">Obrigado! Você receberá nossas novidades.</p>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      className="flex items-center rounded-full bg-cream py-1 pl-4 pr-1 text-ink"
    >
      <input
        type="email"
        required
        placeholder="Seu e-mail"
        aria-label="Seu e-mail"
        className="w-full bg-transparent text-sm outline-none placeholder:text-ink/50"
      />
      <button
        type="submit"
        aria-label="Cadastrar e-mail"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose text-white transition hover:bg-ink"
      >
        <ArrowRight size={18} />
      </button>
    </form>
  );
}