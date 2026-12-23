import { pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./helpers";

// Assinantes da newsletter captados no rodapé do site.
export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: id(),
  email: text("email").notNull().unique(),
  createdAt: createdAt(),
});
