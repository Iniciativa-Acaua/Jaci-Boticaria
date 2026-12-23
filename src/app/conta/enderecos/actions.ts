"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import {
  createAddress,
  deleteAddress,
  setDefaultAddress,
  updateAddress,
  type AddressListResult,
  type AddressMutationResult,
} from "@/lib/checkout/addresses";

const EXPIRED = "Sua sessão expirou. Entre novamente.";

export async function createAddressAction(
  input: unknown,
): Promise<AddressMutationResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };
  const result = await createAddress(user.id, input);
  if (result.ok) revalidatePath("/conta/enderecos");
  return result;
}

export async function updateAddressAction(
  id: string,
  input: unknown,
): Promise<AddressMutationResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };
  const result = await updateAddress(user.id, id, input);
  if (result.ok) revalidatePath("/conta/enderecos");
  return result;
}

export async function deleteAddressAction(
  id: string,
): Promise<AddressListResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };
  const result = await deleteAddress(user.id, id);
  if (result.ok) revalidatePath("/conta/enderecos");
  return result;
}

export async function setDefaultAddressAction(
  id: string,
): Promise<AddressListResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: EXPIRED };
  const result = await setDefaultAddress(user.id, id);
  if (result.ok) revalidatePath("/conta/enderecos");
  return result;
}
