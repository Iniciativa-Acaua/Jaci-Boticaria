import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

// Route handler de upload de avatar para o Vercel Blob (upload direto do navegador).
// Usado na página de configurações da conta; qualquer usuário logado pode enviar o próprio avatar.

/**
 * POST: recebe o corpo do protocolo handleUpload e devolve o token/resultado em JSON.
 * Responde 403 sem login e 400 em falha no envio ou caminho inválido.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  // Permissão: exige usuário autenticado.
  if (!user) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        // Cada pessoa só escreve na própria pasta (avatares/<id do usuário>/),
        // impedindo sobrescrever arquivos de outros usuários.
        if (!pathname.startsWith(`avatares/${user.id}/`)) {
          throw new Error("Caminho inválido");
        }
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
          maximumSizeInBytes: 3 * 1024 * 1024, // 3 MB
          // Sufixo aleatório evita colisão de nomes e cache de avatar antigo.
          addRandomSuffix: true,
        };
      },
    });

    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Falha no envio" },
      { status: 400 },
    );
  }
}