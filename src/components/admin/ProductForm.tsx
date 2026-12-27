"use client";

import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Eye,
  FlaskRound,
  Pencil,
  Shirt,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ProductType } from "@/lib/domain/product-options";
import {
  cents,
  str,
  type CategoryOption,
  type SavedProduct,
} from "./form-utils";
import PerfumeForm from "./PerfumeForm";
import ClothingForm from "./ClothingForm";
import ProductPreview, { type PreviewDraft } from "./ProductPreview";

const TYPE_OPTIONS = [
  {
    value: "perfume",
    label: "Perfume",
    hint: "Volume, concentração e notas olfativas",
    Icon: FlaskRound,
  },
  {
    value: "roupa",
    label: "Roupa",
    hint: "Tamanho, cor, material e modelagem",
    Icon: Shirt,
  },
] as const;

export default function ProductForm({
  categories,
}: {
  categories: CategoryOption[];
}) {
  const [type, setType] = useState<ProductType | null>(null);
  // Formulários já abertos continuam montados (ocultos) para não perder o que
  // foi digitado ao alternar entre Perfume e Roupa
  const [mounted, setMounted] = useState<Record<ProductType, boolean>>({
    perfume: false,
    roupa: false,
  });
  // Muda depois de salvar para remontar os formulários vazios no próximo cadastro
  const [formKey, setFormKey] = useState(0);
  const [created, setCreated] = useState<SavedProduct | null>(null);
  const [preview, setPreview] = useState<PreviewDraft | null>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const syncTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  // Lê o formulário ativo e atualiza a prévia; espera um instante porque
  // imagens e variações mudam por estado e só aparecem no DOM depois do render
  function scheduleSync(kind: ProductType) {
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      const form = columnsRef.current?.querySelector<HTMLFormElement>(
        `form[data-kind="${kind}"]`,
      );
      if (!form) return;
      const fd = new FormData(form);
      // A primeira miniatura do campo de imagens (inclusive durante o envio)
      const thumb = form.querySelector<HTMLImageElement>("ul li img");
      setPreview({
        type: kind,
        name: str(fd, "name"),
        badge: str(fd, "badge"),
        image: thumb?.getAttribute("src") ?? null,
        price: cents(str(fd, "v_price")),
        compareAtPrice: cents(str(fd, "v_compare")),
        variantCount: fd.getAll("v_price").length,
      });
    }, 80);
  }

  function selectType(value: ProductType) {
    setType(value);
    setCreated(null);
    setMounted((prev) => (prev[value] ? prev : { ...prev, [value]: true }));
    scheduleSync(value);
  }

  function handleCreated(saved: SavedProduct) {
    setCreated(saved);
    setType(null);
    setPreview(null);
    setMounted({ perfume: false, roupa: false });
    setFormKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const previewReady = type !== null && preview?.type === type;

  return (
    <div className="mt-8">
      <div
        ref={columnsRef}
        className="xl:grid xl:grid-cols-[minmax(0,1fr)_19rem] xl:items-start xl:gap-8"
      >
        <div className="min-w-0 space-y-8">
          {created && (
            <div
              role="status"
              className="rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p>
                    <strong className="font-medium">
                      &ldquo;{created.name}&rdquo;
                    </strong>{" "}
                    foi cadastrado e já está à venda na loja.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`/produto/${created.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-full bg-green-700 px-4 py-2 text-xs font-medium text-white transition hover:bg-green-800"
                    >
                      Ver na loja <ExternalLink size={14} />
                    </Link>
                    <Link
                      href={`/admin/produtos/${created.id}/editar`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-green-300 bg-white px-4 py-2 text-xs font-medium text-green-800 transition hover:border-green-500"
                    >
                      <Pencil size={13} /> Editar produto
                    </Link>
                    <Link
                      href="/admin/produtos"
                      className="inline-flex items-center gap-1.5 rounded-full border border-green-300 bg-white px-4 py-2 text-xs font-medium text-green-800 transition hover:border-green-500"
                    >
                      Ver todos os produtos
                    </Link>
                  </div>
                  <p className="mt-3 text-xs text-green-700">
                    Para cadastrar outro, escolha um tipo abaixo.
                  </p>
                </div>
              </div>
            </div>
          )}

          <fieldset>
            <legend className="mb-3 flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-rose text-xs font-semibold text-white">
                1
              </span>
              <span className="text-sm font-medium">
                Que tipo de produto você vai cadastrar?
              </span>
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              {TYPE_OPTIONS.map(({ value, label, hint, Icon }) => {
                const selected = type === value;
                const open = mounted[value];
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectType(value)}
                    className={`relative flex items-center gap-4 rounded-2xl border-2 p-5 text-left transition ${
                      selected
                        ? "border-rose bg-white shadow-md shadow-rose/10"
                        : "border-transparent bg-white shadow-sm hover:border-rose/40"
                    }`}
                  >
                    <span
                      className={`flex size-14 shrink-0 items-center justify-center rounded-xl transition ${
                        selected ? "bg-rose text-white" : "bg-blush text-rose"
                      }`}
                    >
                      <Icon size={28} strokeWidth={1.4} />
                    </span>

                    <span className="min-w-0">
                      <span className="block text-lg font-medium">{label}</span>
                      <span className="block text-sm text-ink/60">{hint}</span>
                      {open && !selected && (
                        <span className="mt-1 block text-xs font-medium text-rose">
                          Rascunho em andamento
                        </span>
                      )}
                    </span>

                    {selected && (
                      <CheckCircle2
                        size={20}
                        className="absolute right-4 top-4 text-rose"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {previewReady && (
            <details className="group rounded-2xl border border-ink/10 bg-white shadow-sm xl:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-2xl px-5 py-3.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <Eye size={16} className="text-rose" /> Prévia na loja
                </span>
                <ChevronDown
                  size={16}
                  className="text-ink/40 transition group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-ink/10 p-4">
                <div className="mx-auto max-w-60">
                  <ProductPreview draft={preview} />
                </div>
                <p className="mt-3 text-center text-xs text-ink/50">
                  É assim que o cartão aparece no catálogo.
                </p>
              </div>
            </details>
          )}

          {type === null && (
            <div className="rounded-2xl border border-dashed border-ink/15 px-5 py-10 text-center">
              <p className="text-sm font-medium text-ink/70">
                Escolha Perfume ou Roupa acima
              </p>
              <p className="mt-1 text-xs text-ink/50">
                O formulário aparece aqui com os campos certos para cada tipo.
              </p>
            </div>
          )}

          <div hidden={type !== "perfume"}>
            {mounted.perfume && (
              <PerfumeForm
                key={`perfume-${formKey}`}
                categories={categories.filter((c) => c.type === "perfume")}
                onDone={handleCreated}
                onDraft={() => scheduleSync("perfume")}
              />
            )}
          </div>
          <div hidden={type !== "roupa"}>
            {mounted.roupa && (
              <ClothingForm
                key={`roupa-${formKey}`}
                categories={categories.filter((c) => c.type === "roupa")}
                onDone={handleCreated}
                onDraft={() => scheduleSync("roupa")}
              />
            )}
          </div>
        </div>

        {previewReady && (
          <aside className="hidden xl:sticky xl:top-20 xl:block">
            <p className="mb-2.5 text-xs font-medium uppercase tracking-widest text-ink/45">
              Prévia na loja
            </p>
            <ProductPreview draft={preview} />
            <p className="mt-2.5 text-xs text-ink/50">
              É assim que o cartão aparece no catálogo da loja.
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}
