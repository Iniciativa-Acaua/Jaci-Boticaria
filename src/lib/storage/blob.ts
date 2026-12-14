import "server-only";
import { del } from "@vercel/blob";

// Remoção de imagens no Vercel Blob (storage das fotos de produto).

// Só apaga o que está no Blob; URLs coladas de outros sites são ignoradas
const isBlobUrl = (url: string) => {
  try {
    return new URL(url).hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
};

/**
 * Apaga do Blob as URLs informadas que pertencem a ele. Não lança erro:
 * falhas são apenas registradas no log.
 */
export async function deleteBlobs(urls: string[]) {
  const mine = urls.filter(isBlobUrl);
  if (mine.length === 0) return;

  try {
    await del(mine);
  } catch (e) {
    // Falhar aqui não pode impedir a edição do produto
    console.error("Não foi possível apagar imagens do Blob", e);
  }
}