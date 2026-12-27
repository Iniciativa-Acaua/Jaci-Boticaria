import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import RegisterForm from "@/components/auth/RegisterForm";
import { safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

// Página de cadastro (/cadastrar). Aceita ?next= para voltar ao destino após criar a conta.
// Quem já está logado é redirecionado direto.
type Props = { searchParams: Promise<{ next?: string | string[] }> };

async function Content({ searchParams }: Props) {
  const [{ next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  // safeNext valida o ?next= (evita open redirect); vazio se inválido.
  const target = safeNext(next, "");

  // Já autenticado: não mostra o formulário, segue para o destino ou a home.
  if (user) redirect(target || "/");

  return (
    <AuthCard
      eyebrow="Bem-vindo à Essência"
      title="Criar conta"
      subtitle="Leva menos de um minuto. Preencha seus dados e aproveite o melhor da loja."
      footer={
        <>
          Já tem conta?{" "}
          {/* Preserva o destino ao alternar para o login. */}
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

// Casca síncrona: o acesso a searchParams e à sessão fica em Content, sob Suspense.
export default function RegisterPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-[640px]" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}