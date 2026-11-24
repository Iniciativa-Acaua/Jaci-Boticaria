"use client";

import { useState } from "react";
import { Field, inputClass } from "./ui";

export default function ImageUrlsField({
  defaultValue = "",
}: {
  defaultValue?: string;
}) {
  const [value, setValue] = useState(defaultValue);

  const urls = value
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="sm:col-span-2">
      <Field label="URLs das imagens">
        <textarea
          name="imageUrls"
          required
          rows={3}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={inputClass}
          placeholder="https://..."
        />
      </Field>

      {urls.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {urls.map((url, i) => (
            <div
              key={`${url}-${i}`}
              className="relative aspect-[3/4] overflow-hidden rounded-xl border border-ink/10 bg-blush"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Imagem ${i + 1}`}
                className="size-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.opacity = "0.15";
                }}
              />
              {i === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium text-white">
                  Principal
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}