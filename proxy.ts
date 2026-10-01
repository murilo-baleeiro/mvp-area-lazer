import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "@/lib/auth/session";

// Rotas que requerem autenticação
const PROTECTED_ROUTES = ["/dashboard"];

// Rotas de autenticação (redirecionar se já logado)
const AUTH_ROUTES = ["/login"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  );
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  const sessionToken = request.cookies.get("session")?.value;
  const session = await decrypt(sessionToken);
  const isAuthenticated = !!session;

  // Usuário não autenticado tentando acessar rota protegida
  if (isProtected && !isAuthenticated) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Usuário autenticado tentando acessar tela de login
  if (isAuthRoute && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Aplica o proxy em todas as rotas exceto:
     * - _next/static (arquivos estáticos)
     * - _next/image (otimização de imagens)
     * - favicon.ico
     * - api (rotas de API)
     */
    "/((?!_next/static|_next/image|favicon.ico|api).*)",
  ],
};
