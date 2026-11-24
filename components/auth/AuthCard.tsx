import { FlaskRound } from "lucide-react";
import type { ReactNode } from "react";

export default function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-7xl justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-rose/10 ring-1 ring-ink/5 sm:p-10">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-blush">
            <FlaskRound size={28} strokeWidth={1.3} className="text-rose" />
          </span>
          <h1 className="font-serif text-3xl">{title}</h1>
          <p className="mt-2 text-sm text-ink/60">{subtitle}</p>
        </div>

        {children}

        <p className="mt-6 text-center text-sm text-ink/65">{footer}</p>
      </div>
    </div>
  );
}