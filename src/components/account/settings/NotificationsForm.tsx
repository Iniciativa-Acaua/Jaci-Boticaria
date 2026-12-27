"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { updateNotificationsAction, type FormState } from "@/app/conta/actions";

const initial: FormState = {};

function Toggle({
  name,
  title,
  description,
  defaultChecked,
}: {
  name: string;
  title: string;
  description: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-6 rounded-2xl border border-ink/10 px-5 py-4 transition hover:border-rose/50">
      <span>
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-ink/60">{description}</span>
      </span>
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/20 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-rose peer-checked:after:translate-x-5 peer-focus-visible:ring-4 peer-focus-visible:ring-rose/25" />
    </label>
  );
}

export default function NotificationsForm({
  promotions,
  orders,
}: {
  promotions: boolean;
  orders: boolean;
}) {
  const [state, action, pending] = useActionState(updateNotificationsAction, initial);

  return (
    <form action={action} className="space-y-4">
      <Toggle
        name="promotions"
        title="Promoções e cupons"
        description="Ofertas, lançamentos e cupons de desconto."
        defaultChecked={promotions}
      />
      <Toggle
        name="orders"
        title="Atualizações de pedidos"
        description="Receba por e-mail e WhatsApp avisos de pedido recebido, pagamento, envio, entrega e cancelamento. Os avisos no site continuam sempre na sua central de notificações."
        defaultChecked={orders}
      />

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
          {state.success}
        </p>
      )}

      <div className="flex pt-2 sm:justify-end">
        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-7 py-3 text-sm font-medium text-white transition hover:bg-rose disabled:opacity-60 sm:w-auto"
        >
          {pending && <Loader2 size={16} className="animate-spin" />}
          Salvar preferências
        </button>
      </div>
    </form>
  );
}