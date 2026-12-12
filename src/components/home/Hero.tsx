import { getActiveBanners } from "@/lib/queries/catalog";
import HeroCarousel, { type Slide } from "./HeroCarousel";

const fallback: Slide[] = [
  {
    id: "default",
    title: "Beleza que inspira confiança",
    subtitle: "Perfumes e roupas para todos os momentos.",
    ctaLabel: "Descobrir Ofertas",
    ctaHref: "/destaques",
    imageUrl: "/banner-1.jpg",
  },
];

export default async function Hero() {
  const rows = await getActiveBanners();
  const slides: Slide[] = rows.length ? rows : fallback;
  return <HeroCarousel slides={slides} />;
}