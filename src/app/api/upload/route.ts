import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

// Route handler de upload de imagens de produtos para o Vercel Blob (upload direto do navegador).
// Usado pelo formulário de produtos do admin; só administradores podem gerar o token.

/**
 * POST: recebe o corpo do protocolo handleUpload e devolve o token/resultado em JSON.
 * Responde 403 sem permissão e 400 em falha no envio.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  // Permissão: apenas role "admin".
  if (user?.role !== "admin") {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const json = await handleUpload({
      body,
      request,
      // Restrições aplicadas ao token: só imagens, com tamanho máximo.
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/avif",
        ],
        maximumSizeInBytes: 8 * 1024 * 1024, // 8 MB
        addRandomSuffix: true, // evita sobrescrever arquivos com o mesmo nome
      }),
    });

    return NextResponse.json(json);
  } catch (e) {
    console.error("Erro no upload:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Falha no envio" },
      { status: 400 },
    );
  }
}