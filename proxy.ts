/**
 * proxy.ts — Proxy de autenticação e segurança (Next.js 16+).
 *
 * Executado em CADA REQUEST antes dos layouts/pages — primeira linha de defesa.
 *
 * Responsabilidades:
 * 1. Proteger todas as rotas /dashboard/* — redireciona para /login sem sessão.
 * 2. Proteger todas as rotas /api/* — retorna 401 JSON sem sessão.
 * 3. Redirecionar usuário autenticado que tenta acessar /login.
 * 4. Adicionar headers de segurança HTTP em todas as respostas.
 */

import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Rotas que exigem autenticação (prefixos de página — fazem redirect)
const PROTECTED_PREFIXES = ["/dashboard"];
// Rotas de API que exigem autenticação — retornam JSON 401 (não redirect)
const PROTECTED_API_PREFIXES = ["/api"];
// Rotas públicas que usuários autenticados não devem acessar
const AUTH_ROUTES = ["/login"];

// Nome do cookie — deve ser idêntico ao definido em lib/auth/session.ts
const COOKIE_NAME = "_s";

/**
 * Verifica o JWT do cookie de sessão diretamente, sem importar
 * lib/auth/session.ts (que usa next/headers — não disponível no proxy).
 */
async function getSessionFromRequest(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;

  const secret = process.env.SESSION_SECRET;
  if (!secret) return false;

  try {
    await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
    });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isProtectedApi = PROTECTED_API_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  // Só verifica JWT quando necessário (protege rotas ou redireciona login)
  let isAuthenticated = false;
  if (isProtected || isProtectedApi || isAuthRoute) {
    isAuthenticated = await getSessionFromRequest(request);
  }

  // Usuário não autenticado tentando acessar rota protegida (página)
  if (isProtected && !isAuthenticated) {
    return addSecurityHeaders(
      NextResponse.redirect(new URL("/login", request.url))
    );
  }

  // Usuário não autenticado tentando acessar rota de API protegida
  // Retorna 401 JSON (não redirect, pois é uma API chamada por JS/fetch)
  if (isProtectedApi && !isAuthenticated) {
    return addSecurityHeaders(
      NextResponse.json({ error: "Não autenticado." }, { status: 401 })
    );
  }

  // Usuário autenticado tentando acessar /login — manda para dashboard
  if (isAuthRoute && isAuthenticated) {
    return addSecurityHeaders(
      NextResponse.redirect(new URL("/dashboard", request.url))
    );
  }

  return addSecurityHeaders(NextResponse.next());
}

/**
 * Adiciona headers de segurança HTTP recomendados em toda resposta.
 */
function addSecurityHeaders(response: NextResponse): NextResponse {
  const h = response.headers;

  // Impede que o browser "adivinhe" o Content-Type
  h.set("X-Content-Type-Options", "nosniff");

  // Impede exibição em iframes (proteção contra clickjacking)
  h.set("X-Frame-Options", "DENY");

  // Força HTTPS por 1 ano em produção
  if (process.env.NODE_ENV === "production") {
    h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  // Controla referrer para não vazar paths internos
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Restringe permissões do browser (câmera, microfone etc.)
  h.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );

  // CSP — em dev inclui 'unsafe-eval' (exigido pelo React para debugging).
  // Em produção o React nunca usa eval(), então a política é mais restrita.
  const isDev = process.env.NODE_ENV !== "production";
  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

  h.set(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline'", // necessário para Tailwind CSS
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join("; ")
  );

  return response;
}

export const config = {
  matcher: [
    /*
     * Aplica o proxy em todas as rotas exceto:
     * - _next/static (arquivos estáticos)
     * - _next/image (otimização de imagens)
     * - favicon.ico
     *
     * IMPORTANTE: /api/* NÃO está mais excluído — todas as rotas passam
     * pelo proxy para garantir headers de segurança e autenticação na
     * primeira camada de defesa. As rotas de API ainda têm sua própria
     * verificação interna (defesa em profundidade).
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
