"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useActionState } from "react";
import { submitContactAction, type ContactState } from "@/app/contato/actions";
import { Field, inputClass } from "@/components/admin/ui";
import { SUBJECTS } from "@/lib/domain/contact";

const initial: ContactState = {};

export default function ContactForm({
  defaultName = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultEmail?: string;
}) {
  const [state, action, pending] = useActionState(submitContactAction, initial);
  const f = state.fields;

  if (state.success) {
    return (
      <div role="status" className="flex flex-col items-center py-10 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-green-50">
          <CheckCircle2 size={34} strokeWidth={1.5} className="text-green-600" />
        </span>
        <p className="mt-4 font-serif text-2xl">Mensagem enviada!</p>
        <p className="mt-1 max-w-sm text-sm text-ink/65">{state.success}</p>
        <a
          href="/contato"
          className="mt-6 rounded-full border border-ink/20 px-6 py-2.5 text-sm transition hover:border-rose hover:text-rose"
        >
          Enviar outra mensagem
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      {/* Armadilha para robôs: fica fora da tela e ninguém deve preencher */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Não preencha este campo
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome">
          <input
            name="name"
            required
            autoComplete="name"
            defaultValue={f?.name ?? defaultName}
            className={inputClass}
          />
        </Field>

        <Field label="E-mail">
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={f?.email ?? defaultEmail}
            className={inputClass}
          />
        </Field>

        <Field label="Telefone (opcional)">
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            defaultValue={f?.phone}
            placeholder="(84) 99999-9999"
            className={inputClass}
          />
        </Field>

        <Field label="Assunto">
          <select
            name="subject"
            required
            defaultValue={f?.subject ?? ""}
            className={inputClass}
          >
            <option value="" disabled>
              Selecione
            </option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Mensagem" className="sm:col-span-2">
          <textarea
            name="message"
            required
            rows={6}
            minLength={10}
            maxLength={2000}
            defaultValue={f?.message}
            placeholder="Conte como podemos ajudar. Se for sobre um pedido, informe o número."
            className={inputClass}
          />
        </Field>
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-8 py-3.5 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:w-auto"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        {pending ? "Enviando..." : "Enviar mensagem"}
      </button>
    </form>
  );
}