"use client";

import { ChevronDown, Mail, MailOpen, Phone, Reply, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import {
  deleteMessage,
  setMessageRead,
  type ActionResult,
} from "@/app/admin/mensagens/actions";
import Avatar from "@/components/ui/Avatar";
import { formatDateTime } from "@/lib/utils/format";
import type { MessageDTO } from "@/lib/domain/contact";

export default function MessageCard({ message: m }: { message: MessageDTO }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<ActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  // Abrir uma mensagem não lida marca como lida
  function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !m.isRead) run(() => setMessageRead(m.id, true));
  }

  return (
    <article
      className={`rounded-2xl bg-white shadow-sm ring-1 transition ${
        m.isRead ? "ring-ink/10" : "ring-rose/40"
      }`}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-5 py-4 text-left"
      >
        <Avatar name={m.name} size={40} />

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            {!m.isRead && (
              <span className="size-2 shrink-0 rounded-full bg-rose" aria-label="Não lida" />
            )}
            <span className={`truncate ${m.isRead ? "" : "font-semibold"}`}>{m.name}</span>
            <span className="hidden shrink-0 rounded-full bg-blush px-2.5 py-0.5 text-xs text-ink/70 sm:inline">
              {m.subject}
            </span>
          </span>
          <span className="block truncate text-sm text-ink/55">{m.message}</span>
        </span>

        <span className="hidden shrink-0 text-xs text-ink/50 sm:block">
          {formatDateTime(m.createdAt)}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-ink/40 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-ink/10 px-5 py-5">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a
              href={`mailto:${m.email}`}
              className="flex items-center gap-1.5 text-ink/70 hover:text-rose"
            >
              <Mail size={15} /> {m.email}
            </a>
            {m.phone && (
              <a
                href={`tel:${m.phone}`}
                className="flex items-center gap-1.5 text-ink/70 hover:text-rose"
              >
                <Phone size={15} /> {m.phone}
              </a>
            )}
            <span className="text-ink/50 sm:hidden">{formatDateTime(m.createdAt)}</span>
          </div>

          <p className="whitespace-pre-wrap rounded-xl bg-cream/60 p-4 text-sm leading-relaxed">
            {m.message}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
              className="flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-rose"
            >
              <Reply size={15} /> Responder por e-mail
            </a>

            {m.isRead && (
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => setMessageRead(m.id, false))}
                className="flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-sm transition hover:border-rose hover:text-rose disabled:opacity-50"
              >
                <MailOpen size={15} /> Marcar como não lida
              </button>
            )}

            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Excluir a mensagem de ${m.name}?`)) {
                  run(() => deleteMessage(m.id));
                }
              }}
              className="ml-auto flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={15} /> Excluir
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>
      )}
    </article>
  );
}