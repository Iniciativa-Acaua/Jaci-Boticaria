"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { useState } from "react";
import { AuthField, authInput } from "./AuthField";

export default function PasswordField({
  name = "password",
  label = "Senha",
  hint,
  autoComplete,
  value,
  onChange,
}: {
  name?: string;
  label?: string;
  hint?: string;
  autoComplete: "current-password" | "new-password";
  value?: string;
  onChange?: (value: string) => void;
}) {
  const [show, setShow] = useState(false);

  return (
    <AuthField label={label} hint={hint} icon={Lock}>
      <input
        name={name}
        type={show ? "text" : "password"}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className={`${authInput} pl-10 pr-12`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Ocultar senha" : "Mostrar senha"}
        className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink/45 transition hover:bg-blush hover:text-ink"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </AuthField>
  );
}
