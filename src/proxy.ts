import { NextResponse, type NextRequest } from "next/server";

// Proxy (antigo middleware no Next 16): barra visitantes sem cookie de sessão
// em /admin, /conta, /checkout e /pedido, redirecionando para /entrar com ?next=
// para voltar depois. Só checa a presença do cookie; a validação real da sessão
// e do papel (admin) acontece no servidor, nas páginas e actions.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("essencia_session")) {
    const url = new URL("/entrar", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

// Rotas em que o proxy roda; o resto do site é público.
export const config = {
  matcher: [
    "/admin/:path*",
    "/conta/:path*",
    "/checkout/:path*",
    "/pedido/:path*",
  ],
};