"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Field, inputClass } from "@/components/admin/ui";

export default function PasswordField({
  name = "password",
  label = "Senha",
  hint,
  autoComplete,
}: {
  name?: string;
  label?: string;
  hint?: string;
  autoComplete: "current-password" | "new-password";
}) {
  const [show, setShow] = useState(false);

  return (
    <Field label={label} hint={hint}>
      <div className="relative">
        <input
          name={name}
          type={show ? "text" : "password"}
          required
          autoComplete={autoComplete}
          className={`${inputClass} pr-11`}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Ocultar senha" : "Mostrar senha"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/45 transition hover:text-ink"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </Field>
  );
}