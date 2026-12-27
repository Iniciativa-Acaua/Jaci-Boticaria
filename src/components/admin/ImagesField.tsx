"use client";

import { upload } from "@vercel/blob/client";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Link2,
  Loader2,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { prepareImage } from "@/lib/storage/resize-image";

// Campo de imagens do produto: envio por arrastar/escolher (Vercel Blob), colagem de URL,
// reordenação e remoção. Usado em BaseFields; a primeira imagem é a principal.

// Limite de imagens por produto
const MAX_IMAGES = 8;

// Uma imagem na lista, em envio, pronta ou com erro
type Item = {
  key: string;
  url: string | null; // null enquanto envia (ou se deu erro)
  preview: string | null; // miniatura local durante o envio
  error?: string;
};

// Chave local para identificar itens na lista (não vai para o servidor)
const uid = () => Math.random().toString(36).slice(2);

/** Props: `defaultUrls` são as imagens já salvas ao editar um produto. */
export default function ImagesField({
  defaultUrls = [],
}: {
  defaultUrls?: string[];
}) {
  // Lista ordenada de imagens (a ordem define a principal e a ordem na loja)
  const [items, setItems] = useState<Item[]>(() =>
    defaultUrls.map((url) => ({ key: uid(), url, preview: null })),
  );
  // Destaca a área de soltar arquivos durante o arrastar
  const [dragging, setDragging] = useState(false);
  // Texto do campo "colar endereço"
  const [urlInput, setUrlInput] = useState("");
  // Mensagem de aviso (limite, URL inválida)
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Itens ainda sendo enviados (sem URL final e sem erro)
  const uploading = items.filter((i) => !i.url && !i.error).length;

  // Valida, redimensiona (prepareImage) e envia cada arquivo ao Blob via /api/upload;
  // o item aparece na hora com miniatura local e recebe a URL final ao terminar
  async function addFiles(files: FileList | File[]) {
    setNotice(null);
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    const room = MAX_IMAGES - items.length;

    if (images.length === 0) return;
    if (room <= 0) {
      setNotice(`O limite é de ${MAX_IMAGES} imagens por produto.`);
      return;
    }
    if (images.length > room) {
      setNotice(`Só coube ${room}: o limite é de ${MAX_IMAGES} imagens.`);
    }

    await Promise.all(
      images.slice(0, room).map(async (file) => {
        const key = uid();
        setItems((prev) => [
          ...prev,
          { key, url: null, preview: URL.createObjectURL(file) },
        ]);

        try {
          const ready = await prepareImage(file);
          // Remove caracteres problemáticos do nome do arquivo
          const safeName = ready.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
          const blob = await upload(`produtos/${safeName}`, ready, {
            access: "public",
            handleUploadUrl: "/api/upload",
          });
          setItems((prev) =>
            prev.map((i) => (i.key === key ? { ...i, url: blob.url } : i)),
          );
        } catch (e) {
          const message =
            e instanceof Error && e.message ? e.message : "Falha no envio";
          setItems((prev) =>
            prev.map((i) => (i.key === key ? { ...i, error: message } : i)),
          );
        }
      }),
    );
  }

  // Adiciona uma imagem já hospedada, só aceitando http(s)
  function addUrl() {
    const url = urlInput.trim();
    if (!/^https?:\/\//i.test(url)) {
      setNotice("Cole um endereço que comece com http:// ou https://");
      return;
    }
    if (items.length >= MAX_IMAGES) {
      setNotice(`O limite é de ${MAX_IMAGES} imagens por produto.`);
      return;
    }
    setNotice(null);
    setItems((prev) => [...prev, { key: uid(), url, preview: null }]);
    setUrlInput("");
  }

  // Troca o item de lugar com o vizinho (-1 = antes, 1 = depois)
  function move(index: number, direction: -1 | 1) {
    setItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  const remove = (key: string) =>
    setItems((prev) => prev.filter((i) => i.key !== key));

  // Índice da primeira imagem pronta: recebe o selo "Principal"
  const firstDone = items.findIndex((i) => i.url);

  return (
    <div className="space-y-3 sm:col-span-2">
      <span className="block text-sm font-medium">
        Imagens
        <span aria-hidden="true" className="ml-0.5 text-rose">
          *
        </span>
      </span>

      {/* Esta lista é o que vai para o servidor (uma URL por linha); itens ainda em envio ou com erro ficam de fora */}
      <textarea
        name="imageUrls"
        hidden
        readOnly
        value={items.flatMap((i) => (i.url ? [i.url] : [])).join("\n")}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInput.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInput.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
          dragging
            ? "border-rose bg-rose/5"
            : "border-ink/15 bg-cream/40 hover:border-rose/60"
        }`}
      >
        <ImagePlus size={28} strokeWidth={1.3} className="text-rose" />
        <p className="text-sm">
          <span className="font-medium text-rose">Escolha as fotos</span> ou
          arraste até aqui
        </p>
        <p className="text-xs text-ink/55">
          JPG, PNG, WebP ou AVIF · até {MAX_IMAGES} imagens · a primeira é a
          principal
        </p>
      </div>

      <input
        ref={fileInput}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void addFiles(e.target.files);
          e.target.value = ""; // permite escolher o mesmo arquivo de novo
        }}
      />

      {(notice || uploading > 0) && (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-ink/65"
        >
          {uploading > 0 && <Loader2 size={14} className="animate-spin" />}
          {uploading > 0
            ? `Enviando ${uploading} ${uploading === 1 ? "imagem" : "imagens"}… aguarde antes de salvar.`
            : notice}
        </p>
      )}

      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((item, i) => (
            <li
              key={item.key}
              className="group relative aspect-[3/4] overflow-hidden rounded-xl border border-ink/10 bg-blush"
            >
              {(item.url ?? item.preview) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={(item.url ?? item.preview)!}
                  alt={`Imagem ${i + 1}`}
                  className={`size-full object-cover ${
                    item.url ? "" : "opacity-40"
                  }`}
                />
              )}

              {!item.url && !item.error && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <Loader2 size={24} className="animate-spin text-rose" />
                </span>
              )}

              {item.error && (
                <span className="absolute inset-x-0 bottom-0 bg-red-600/90 px-2 py-1.5 text-center text-[11px] leading-tight text-white">
                  {item.error}
                </span>
              )}

              {i === firstDone && item.url && (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
                  Principal
                </span>
              )}

              <div className="absolute inset-x-1 top-1 flex justify-end gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                {item.url && (
                  <>
                    <button
                      type="button"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label="Mover para antes"
                      className="flex size-8 items-center justify-center rounded-full bg-white/90 text-ink shadow transition hover:text-rose disabled:opacity-30"
                    >
                      <ArrowLeft size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === items.length - 1}
                      aria-label="Mover para depois"
                      className="flex size-8 items-center justify-center rounded-full bg-white/90 text-ink shadow transition hover:text-rose disabled:opacity-30"
                    >
                      <ArrowRight size={15} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => remove(item.key)}
                  aria-label="Remover imagem"
                  className="flex size-8 items-center justify-center rounded-full bg-white/90 text-red-600 shadow transition hover:bg-red-600 hover:text-white"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-ink/10 bg-cream/40 px-3 py-2 focus-within:border-rose focus-within:ring-4 focus-within:ring-rose/15">
          <Link2 size={16} className="shrink-0 text-ink/40" />
          <input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // não envia o formulário
                addUrl();
              }
            }}
            placeholder="Ou cole o endereço de uma imagem"
            aria-label="Endereço de uma imagem"
            className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
          />
        </div>
        <button
          type="button"
          onClick={addUrl}
          className="rounded-full border border-ink/20 px-4 py-2 text-sm transition hover:border-rose hover:text-rose"
        >
          Adicionar
        </button>
      </div>
    </div>
  );
}