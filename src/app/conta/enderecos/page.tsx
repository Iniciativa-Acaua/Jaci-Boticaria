import { Suspense } from "react";
import AddressManager from "@/components/account/AddressManager";
import { requireUser } from "@/lib/auth/guard";
import { listAddresses, MAX_ADDRESSES } from "@/lib/checkout/addresses";

async function Content() {
  const user = await requireUser("/conta/enderecos");
  const addresses = await listAddresses(user.id);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest text-rose">
          Entrega
        </p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl">Endereços</h1>
        <p className="mt-1 text-sm text-ink/60">
          Cadastre e gerencie os endereços usados nas suas compras.
        </p>
      </header>

      <AddressManager
        initialAddresses={addresses}
        defaultRecipient={user.name}
        maxAddresses={MAX_ADDRESSES}
      />
    </div>
  );
}

export default function AddressesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[420px] animate-pulse rounded-3xl bg-blush" />
      }
    >
      <Content />
    </Suspense>
  );
}
