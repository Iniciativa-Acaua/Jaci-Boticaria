import { ChevronDown } from "lucide-react";

// Select estilizado (pílula com seta) usado nos filtros das tabelas de cupons e usuários.

/**
 * Props: `value`/`onChange` controlam o valor; `label` vira aria-label
 * (o select não tem rótulo visível); `children` são as <option>.
 */
export default function FilterSelect({
  value,
  onChange,
  label,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-w-44 flex-1 sm:flex-none">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="w-full appearance-none rounded-full border border-ink/15 bg-white py-2.5 pl-4 pr-9 text-sm outline-none transition hover:border-rose focus:border-rose focus:ring-4 focus:ring-rose/15"
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink/50"
      />
    </div>
  );
}