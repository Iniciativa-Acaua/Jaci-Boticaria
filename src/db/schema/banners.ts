import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";
import { id } from "./helpers";

// Banners do carrossel da home, gerenciados no admin. ctaLabel/ctaHref formam o botão
// de chamada para ação (opcional); position define a ordem; isActive oculta sem apagar.
export const banners = pgTable("banners", {
  id: id(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  ctaLabel: text("cta_label"),
  ctaHref: text("cta_href"),
  imageUrl: text("image_url").notNull(),
  position: integer("position").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});