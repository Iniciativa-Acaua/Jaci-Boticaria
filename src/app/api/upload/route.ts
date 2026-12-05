import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user?.role !== "admin") {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  const body = (await request.json()) as HandleUploadBody;

  try {
    const json = await handleUpload({
      body,
      request,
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