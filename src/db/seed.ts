import "dotenv/config";
import { db } from "./index";
import {
  banners,
  categories,
  clothingDetails,
  perfumeDetails,
  productImages,
  products,
  productVariants,
} from "./schema";

async function main() {
  // ───────────── Categorias ─────────────
  await db
    .insert(categories)
    .values([
      { name: "Perfumes Importados", slug: "perfumes-importados", type: "perfume" },
      { name: "Perfumes Nacionais", slug: "perfumes-nacionais", type: "perfume" },
      { name: "Kits e Presentes", slug: "kits-e-presentes", type: "perfume" },
      { name: "Vestidos", slug: "vestidos", type: "roupa" },
      { name: "Camisetas", slug: "camisetas", type: "roupa" },
      { name: "Blusas", slug: "blusas", type: "roupa" },
      { name: "Calças", slug: "calcas", type: "roupa" },
    ])
    .onConflictDoNothing({ target: categories.slug });

  const allCategories = await db.select().from(categories);
  const catId = (slug: string) => {
    const found = allCategories.find((c) => c.slug === slug);
    if (!found) throw new Error(`Categoria não encontrada: ${slug}`);
    return found.id;
  };

  // ───────────── Perfume de exemplo ─────────────
  await db.transaction(async (tx) => {
    const [p] = await tx
      .insert(products)
      .values({
        slug: "maison-exemplo-noir-intense",
        name: "Noir Intense 100ml",
        brand: "Maison Exemplo",
        description: "Fragrância amadeirada com toque de baunilha.",
        type: "perfume",
        categoryId: catId("perfumes-importados"),
        badge: "Mais vendido",
        isFeatured: true,
      })
      .onConflictDoNothing({ target: products.slug })
      .returning({ id: products.id });

    if (!p) return; // já existe

    await tx.insert(productImages).values({
      productId: p.id,
      url: "/placeholder.jpg",
      alt: "Noir Intense",
      position: 0,
    });

    await tx.insert(perfumeDetails).values({
      productId: p.id,
      gender: "masculino",
      concentration: "eau_de_parfum",
      olfactoryFamily: "Amadeirada",
      topNotes: ["Bergamota", "Pimenta rosa"],
      heartNotes: ["Lavanda", "Gerânio"],
      baseNotes: ["Âmbar", "Baunilha", "Cedro"],
    });

    await tx.insert(productVariants).values([
      { productId: p.id, sku: "NOIR-50", volumeMl: 50, price: 24990, stock: 20 },
      {
        productId: p.id,
        sku: "NOIR-100",
        volumeMl: 100,
        price: 34990,
        compareAtPrice: 42990,
        stock: 12,
      },
    ]);
  });

  // ───────────── Roupa de exemplo ─────────────
  await db.transaction(async (tx) => {
    const [p] = await tx
      .insert(products)
      .values({
        slug: "linha-casual-vestido-midi-elegance",
        name: "Vestido Midi Elegance",
        brand: "Linha Casual",
        description: "Vestido midi leve, ideal para ocasiões especiais.",
        type: "roupa",
        categoryId: catId("vestidos"),
        isFeatured: true,
      })
      .onConflictDoNothing({ target: products.slug })
      .returning({ id: products.id });

    if (!p) return; // já existe

    await tx.insert(productImages).values({
      productId: p.id,
      url: "/placeholder.jpg",
      alt: "Vestido Midi Elegance",
      position: 0,
    });

    await tx.insert(clothingDetails).values({
      productId: p.id,
      gender: "feminino",
      material: "Viscose com elastano",
      fit: "Ajustada",
      careInstructions: "Lavar à mão, não usar alvejante",
    });

    await tx.insert(productVariants).values([
      {
        productId: p.id,
        sku: "VMID-P-ROSA",
        size: "P",
        color: "Rosa",
        price: 17990,
        compareAtPrice: 24990,
        stock: 8,
      },
      {
        productId: p.id,
        sku: "VMID-M-ROSA",
        size: "M",
        color: "Rosa",
        price: 17990,
        compareAtPrice: 24990,
        stock: 10,
      },
    ]);
  });

  // ───────────── Banner (só se ainda não houver nenhum) ─────────────
  const existingBanners = await db.select({ id: banners.id }).from(banners).limit(1);
  if (existingBanners.length === 0) {
    await db.insert(banners).values({
      title: "Beleza que inspira confiança",
      subtitle: "Perfumes e roupas para todos os momentos.",
      ctaLabel: "Descobrir Ofertas",
      ctaHref: "/destaques",
      imageUrl: "/banner-1.jpg",
      position: 0,
    });
  }

  console.log("Seed concluído.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});