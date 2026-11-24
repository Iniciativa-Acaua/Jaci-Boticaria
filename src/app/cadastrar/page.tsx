import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import RegisterForm from "@/components/auth/RegisterForm";
import { safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

type Props = { searchParams: Promise<{ next?: string | string[] }> };

async function Content({ searchParams }: Props) {
  const [{ next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const target = safeNext(next, "");

  if (user) redirect(target || "/");

  return (
    <AuthCard
      title="Criar conta"
      subtitle="Leva menos de um minuto."
      footer={
        <>
          Já tem conta?{" "}
          <Link
            href={target ? `/entrar?next=${encodeURIComponent(target)}` : "/entrar"}
            className="font-medium text-rose hover:underline"
          >
            Entrar
          </Link>
        </>
      }
    >
      <RegisterForm next={target} />
    </AuthCard>
  );
}

export default function CadastrarPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-[640px]" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}