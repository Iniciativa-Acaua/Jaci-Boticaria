import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

// Peças visuais compartilhadas pelos formulários do admin (input, campo, seção e barra de envio).

// Classes Tailwind padrão para input, select e textarea
export const inputClass =
  "w-full rounded-xl border border-ink/10 bg-cream/40 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-ink/35 hover:border-ink/25 focus:border-rose focus:bg-white focus:ring-4 focus:ring-rose/15";

// Rótulo + controle + dica opcional; o <label> envolve o filho, então clicar no texto foca o campo
export function Field({
  label,
  hint,
  required = false,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-rose">
            *
          </span>
        )}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}

// Cartão com título e descrição opcional que agrupa campos do formulário;
// `step` mostra o número do passo antes do título
export function Section({
  title,
  description,
  step,
  children,
}: {
  title: string;
  description?: string;
  step?: number;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 flex items-start gap-3 border-b border-ink/10 pb-4">
        {step !== undefined && (
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-blush text-xs font-semibold text-rose">
            {step}
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-serif text-xl">{title}</h2>
          {description && (
            <p className="mt-1 text-sm text-ink/60">{description}</p>
          )}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

// Barra de envio: cola no rodapé (no celular fica acima da barra flutuante do painel);
// mostra o erro da action e desabilita o botão enquanto `pending`
export function SubmitBar({
  pending,
  error,
  label = "Cadastrar produto",
  pendingLabel = "Salvando...",
}: {
  pending: boolean;
  error: string | null;
  label?: string;
  pendingLabel?: string;
}) {
  return (
    <div className="sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex flex-col-reverse items-stretch gap-3 rounded-t-2xl border-t border-ink/10 bg-cream/95 px-4 py-4 shadow-[0_-10px_24px_-16px_rgba(10,10,10,0.35)] backdrop-blur sm:flex-row sm:items-center sm:gap-4 lg:bottom-0 lg:rounded-none lg:shadow-none">
      <div className="min-w-0 flex-1 text-sm" aria-live="polite">
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 px-3 py-2 text-red-700"
          >
            {error}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-full bg-ink px-8 py-3.5 text-sm font-medium text-white transition hover:bg-rose active:bg-rose disabled:cursor-not-allowed disabled:opacity-60 sm:py-3"
      >
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? pendingLabel : label}
      </button>
    </div>
  );
}
