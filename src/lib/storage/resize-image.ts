// Redimensiona e converte imagens para WebP no navegador, antes do upload.

const MAX_SIDE = 1600; // tamanho padrão (fotos de produto)

// Reduz e converte para WebP antes de enviar. Se algo falhar, envia a original.
// O segundo parâmetro é o lado maior da imagem, em pixels (padrão: 1600).
// Só roda no cliente (usa canvas e createImageBitmap). Retorna o arquivo novo,
// ou o original se não for JPEG/PNG/WebP, se já for pequeno ou se o WebP não compensar.
export async function prepareImage(
  file: File,
  maxSide = MAX_SIDE,
): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;

  try {
    const bitmap = await createImageBitmap(file);
    // Nunca aumenta a imagem: escala máxima é 1
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));

    // Já é pequena: não vale reprocessar
    if (scale === 1 && file.size < 800 * 1024) {
      bitmap.close();
      return file;
    }

    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.86),
    );
    // Se o WebP não ficou menor, mantém a original (qualidade 0.86)
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", {
      type: "image/webp",
    });
  } catch {
    return file;
  }
}