import { Suspense } from "react";
import CheckoutClient from "@/components/checkout/CheckoutClient";
import { requireUser } from "@/lib/auth/guard";
import { listAddresses } from "@/lib/checkout/addresses";
import { getPaymentProvider } from "@/lib/checkout/payment";

async function Content() {
  const user = await requireUser("/checkout");
  const addresses = await listAddresses(user.id);
  const provider = getPaymentProvider();

  return (
    <CheckoutClient
      customer={{ name: user.name, email: user.email, cpf: user.cpf }}
      initialAddresses={addresses}
      paymentProvider={provider}
      mpPublicKey={
        provider === "mercadopago"
          ? (process.env.NEXT_PUBLIC_MERCADOPAGO_PUBLIC_KEY ?? "")
          : undefined
      }
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="h-[460px] animate-pulse rounded-3xl bg-blush" />
        </div>
      }
    >
      <Content />
    </Suspense>
  );
}
