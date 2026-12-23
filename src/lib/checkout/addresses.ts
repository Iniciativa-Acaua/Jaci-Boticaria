import "server-only";
import { and, asc, count, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import type { AddressDTO } from "@/lib/domain/checkout";
import { addressSchema, UUID_RE } from "@/lib/validators/checkout";

export const MAX_ADDRESSES = 20;

type AddressRow = typeof addresses.$inferSelect;

const toDTO = (a: AddressRow): AddressDTO => ({
  id: a.id,
  label: a.label,
  recipient: a.recipient,
  zipCode: a.zipCode,
  street: a.street,
  number: a.number,
  complement: a.complement,
  neighborhood: a.neighborhood,
  city: a.city,
  state: a.state,
  isDefault: a.isDefault,
});

export type AddressListResult =
  | { ok: true; addresses: AddressDTO[] }
  | { ok: false; error: string };

export type AddressMutationResult =
  | { ok: true; address: AddressDTO; addresses: AddressDTO[] }
  | { ok: false; error: string };

const firstIssue = (issues: { message: string }[]) =>
  issues[0]?.message ?? "Dados inválidos";

export async function listAddresses(userId: string): Promise<AddressDTO[]> {
  const rows = await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), asc(addresses.recipient));
  return rows.map(toDTO);
}

export async function countAddresses(userId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(addresses)
    .where(eq(addresses.userId, userId));
  return row?.value ?? 0;
}

export async function createAddress(
  userId: string,
  input: unknown,
): Promise<AddressMutationResult> {
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error.issues) };
  const data = parsed.data;

  const existing = await countAddresses(userId);
  if (existing >= MAX_ADDRESSES)
    return { ok: false, error: `Você pode salvar até ${MAX_ADDRESSES} endereços.` };

  // O primeiro endereço vira padrão automaticamente
  const makeDefault = data.isDefault || existing === 0;

  const [created] = await db.transaction(async (tx) => {
    if (makeDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }
    return tx
      .insert(addresses)
      .values({ userId, ...data, isDefault: makeDefault })
      .returning();
  });

  return {
    ok: true,
    address: toDTO(created),
    addresses: await listAddresses(userId),
  };
}

export async function updateAddress(
  userId: string,
  id: string,
  input: unknown,
): Promise<AddressMutationResult> {
  if (!UUID_RE.test(id)) return { ok: false, error: "Endereço inválido" };
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error.issues) };
  const data = parsed.data;

  const [current] = await db
    .select()
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .limit(1);
  if (!current) return { ok: false, error: "Endereço não encontrado" };

  // O endereço padrão só deixa de ser padrão quando outro é marcado como padrão
  const makeDefault = data.isDefault || current.isDefault;

  await db.transaction(async (tx) => {
    if (makeDefault && !current.isDefault) {
      await tx
        .update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, userId));
    }
    await tx
      .update(addresses)
      .set({ ...data, isDefault: makeDefault })
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)));
  });

  const rows = await listAddresses(userId);
  const address = rows.find((a) => a.id === id);
  if (!address) return { ok: false, error: "Endereço não encontrado" };
  return { ok: true, address, addresses: rows };
}

export async function deleteAddress(
  userId: string,
  id: string,
): Promise<AddressListResult> {
  if (!UUID_RE.test(id)) return { ok: false, error: "Endereço inválido" };

  const [current] = await db
    .select()
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .limit(1);
  if (!current) return { ok: false, error: "Endereço não encontrado" };

  await db.transaction(async (tx) => {
    await tx
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)));
    if (current.isDefault) {
      const [next] = await tx
        .select({ id: addresses.id })
        .from(addresses)
        .where(eq(addresses.userId, userId))
        .orderBy(asc(addresses.recipient))
        .limit(1);
      if (next) {
        await tx
          .update(addresses)
          .set({ isDefault: true })
          .where(eq(addresses.id, next.id));
      }
    }
  });

  return { ok: true, addresses: await listAddresses(userId) };
}

export async function setDefaultAddress(
  userId: string,
  id: string,
): Promise<AddressListResult> {
  if (!UUID_RE.test(id)) return { ok: false, error: "Endereço inválido" };

  const [current] = await db
    .select({ id: addresses.id })
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
    .limit(1);
  if (!current) return { ok: false, error: "Endereço não encontrado" };

  await db.transaction(async (tx) => {
    await tx
      .update(addresses)
      .set({ isDefault: false })
      .where(and(eq(addresses.userId, userId), ne(addresses.id, id)));
    await tx
      .update(addresses)
      .set({ isDefault: true })
      .where(and(eq(addresses.userId, userId), eq(addresses.id, id)));
  });

  return { ok: true, addresses: await listAddresses(userId) };
}
