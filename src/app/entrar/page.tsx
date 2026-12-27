import { redirect } from "next/navigation";
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import LoginForm from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import Link from "next/link";

// Página de login (/entrar). Aceita ?next= para voltar ao destino após autenticar.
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
      eyebrow="Que bom te ver"
      title="Entrar"
      subtitle="Acesse sua conta para acompanhar pedidos, cupons e ofertas exclusivas."
      footer={
        <>
          Ainda não tem conta?{" "}
          {/* Preserva o destino ao alternar para o cadastro. */}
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

// Casca síncrona: o acesso a searchParams e à sessão fica em Content, sob Suspense.
export default function LoginPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="h-[520px]" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}