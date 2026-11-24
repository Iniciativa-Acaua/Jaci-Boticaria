import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import LoginForm from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import Link from "next/link";

type Props = { searchParams: Promise<{ next?: string | string[] }> };

async function Content({ searchParams }: Props) {
  const [{ next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const target = safeNext(next, "");

  if (user) redirect(target || "/");

  return (
    <AuthCard
      title="Entrar"
      subtitle="Acesse sua conta para continuar."
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link
            href={target ? `/cadastrar?next=${encodeURIComponent(target)}` : "/cadastrar"}
            className="font-medium text-rose hover:underline"
          >
            Criar conta
          </Link>
        </>
      }
    >
      <LoginForm next={target} />
    </AuthCard>
  );
}

export default function EntrarPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-[520px]" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}