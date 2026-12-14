import { pgEnum } from "drizzle-orm/pg-core";
import {
  CONCENTRATION_VALUES,
  GENDER_VALUES,
  PRODUCT_TYPES,
} from "../../lib/domain/product-options";

// Enums do Postgres. Tipo de produto, gênero e concentração vêm de lib/domain/product-options,
// para que formulários e banco usem a mesma lista de valores.
// Papel do usuário: "admin" acessa o painel /admin.
export const roleEnum = pgEnum("role", ["customer", "admin"]);
export const productTypeEnum = pgEnum("product_type", PRODUCT_TYPES);
export const genderEnum = pgEnum("gender", GENDER_VALUES);
export const concentrationEnum = pgEnum("concentration", CONCENTRATION_VALUES);

// Ciclo do pedido: pendente (aguardando pagamento) -> pago -> enviado -> entregue; ou cancelado.
export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "canceled",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "pix",
  "credit_card",
  "boleto",
]);

// Conta "blocked" não consegue usar a loja (bloqueio feito pelo admin).
export const userStatusEnum = pgEnum("user_status", ["active", "blocked"]);