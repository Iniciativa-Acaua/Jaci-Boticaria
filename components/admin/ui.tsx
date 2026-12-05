import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-xl border border-ink/10 bg-cream/40 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-ink/35 hover:border-ink/25 focus:border-rose focus:bg-white focus:ring-4 focus:ring-rose/15";

export function Field({
  label,
  hint,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink/55">{hint}</span>}
    </label>
  );
}

export function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 border-b border-ink/10 pb-4">
        <h2 className="font-serif text-xl">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-ink/60">{description}</p>
        )}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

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
    <div className="sticky bottom-0 z-10 -mx-4 border-t border-ink/10 bg-cream/90 px-4 py-4 backdrop-blur">
          <div className="-mx-4 border-t border-ink/10 bg-cream/90 px-4 py-4 backdrop-blur lg:sticky lg:bottom-0 lg:z-10">
        <div className="min-w-0 flex-1 text-sm">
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
          className="flex items-center gap-2 rounded-full bg-ink px-8 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          {pending ? pendingLabel : label}
        </button>
      </div>
    </div>
  );
}