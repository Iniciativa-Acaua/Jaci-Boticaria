import { redirect } from "next/navigation";
import { Suspense } from "react";
import AccountNav from "@/components/account/AccountNav";
import { getCurrentUser } from "@/lib/auth/session";
import { getUnreadNotificationCount } from "@/lib/queries/notifications";

async function Guard({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar?next=/conta");
  const unread = await getUnreadNotificationCount(user.id);

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[250px_1fr] lg:gap-8">
      <AccountNav unread={unread} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-6xl animate-pulse px-4 py-8" />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}