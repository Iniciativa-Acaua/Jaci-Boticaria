import "server-only";
import { del } from "@vercel/blob";

// Só apaga o que está no Blob; URLs coladas de outros sites são ignoradas
const isBlobUrl = (url: string) => {
  try {
    return new URL(url).hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
};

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