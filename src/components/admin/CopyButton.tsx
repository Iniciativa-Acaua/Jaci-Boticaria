"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

// Botão que copia um texto (ex.: código de cupom) e mostra um check por 2s.

/** Props: `text` é o que será copiado; `label` serve de aria-label/tooltip. */
export default function CopyButton({
  text,
  label = "Copiar código",
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  // Controla o ícone de "copiado" (volta ao normal após 2s)
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Navegadores sem a API de área de transferência
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      title={copied ? "Copiado!" : label}
      className={className}
    >
      {copied ? <Check size={18} /> : <Copy size={18} />}
    </button>
  );
}