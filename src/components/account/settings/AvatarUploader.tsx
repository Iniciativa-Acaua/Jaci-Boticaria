"use client";

import { upload } from "@vercel/blob/client";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { updateAvatarAction } from "@/app/conta/actions";
import Avatar from "@/components/ui/Avatar";
import { prepareImage } from "@/lib/storage/resize-image";

export default function AvatarUploader({
  userId,
  name,
  avatarUrl,
}: {
  userId: string;
  name: string;
  avatarUrl: string | null;
}) {
  const [url, setUrl] = useState(avatarUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setBusy(true);
    try {
      const ready = await prepareImage(file, 512);
      const safeName = ready.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
      const blob = await upload(`avatares/${userId}/${safeName}`, ready, {
        access: "public",
        handleUploadUrl: "/api/upload/avatar",
      });
      const result = await updateAvatarAction(blob.url);
      if (!result.ok) throw new Error(result.error);
      setUrl(blob.url);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Não foi possível enviar a foto");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setBusy(true);
    const result = await updateAvatarAction(null);
    if (result.ok) setUrl(null);
    else setError(result.error);
    setBusy(false);
  }

  return (
    <div>
      <span className="mb-2 block text-sm font-medium">Foto de perfil</span>

      <div className="flex flex-wrap items-center gap-5">
        <div className="relative">
          <Avatar name={name} src={url} size={88} className={busy ? "opacity-40" : ""} />
          {busy && (
            <Loader2
              size={26}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-spin text-rose"
            />
          )}
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              className="flex items-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm transition hover:border-rose hover:text-rose disabled:opacity-50"
            >
              <Camera size={16} /> Alterar foto
            </button>
            {url && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRemove}
                className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={16} /> Remover
              </button>
            )}
          </div>
          <p className="text-xs text-ink/55">JPG, PNG ou WebP, até 3 MB.</p>
          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}
        </div>
      </div>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}