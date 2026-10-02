"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { userRepository } from "@/lib/db/repositories/user.repository";
import { createSession, deleteSession } from "@/lib/auth/session";

export type LoginState = { error?: string } | null;

// ─── Rate limiting (in-memory, sliding window) ───────────────────────────────
// Limite: 5 tentativas por IP em 15 minutos.
// Em produção com múltiplas instâncias, use Redis ou similar.
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutos

type AttemptRecord = { count: number; resetAt: number };
const loginAttempts = new Map<string, AttemptRecord>();

function getClientIp(headersList: Awaited<ReturnType<typeof headers>>): string {
  return (
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown"
  );
}

function checkRateLimit(ip: string): { blocked: boolean; retryAfterSec: number } {
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (!record || now > record.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { blocked: false, retryAfterSec: 0 };
  }

  if (record.count >= MAX_ATTEMPTS) {
    const retryAfterSec = Math.ceil((record.resetAt - now) / 1000);
    return { blocked: true, retryAfterSec };
  }

  record.count += 1;
  return { blocked: false, retryAfterSec: 0 };
}

function clearRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}

// ─── Login ────────────────────────────────────────────────────────────────────
export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const headersList = await headers();
  const ip = getClientIp(headersList);

  // 1. Rate limiting — verifica antes de qualquer acesso ao banco
  const rateLimit = checkRateLimit(ip);
  if (rateLimit.blocked) {
    const minutes = Math.ceil(rateLimit.retryAfterSec / 60);
    return {
      error: `Muitas tentativas de login. Tente novamente em ${minutes} minuto(s).`,
    };
  }

  const username = (formData.get("username") as string)?.trim();
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { error: "Preencha usuário e senha." };
  }

  // 2. Busca usuário — sempre executa bcrypt para evitar timing attack por
  //    enumeração de usuário (um atacante não consegue distinguir "usuário
  //    inexistente" de "senha errada" pelo tempo de resposta).
  const user = await userRepository.findByUsername(username);

  // Senha dummy usada quando o usuário não existe, para manter timing constante
  const DUMMY_HASH =
    "$2b$12$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const hashToCompare = user?.password ?? DUMMY_HASH;

  const passwordMatch = await bcrypt.compare(password, hashToCompare);

  if (!user || !user.active || !passwordMatch) {
    // Mensagem genérica — não revela se o usuário existe
    return { error: "Usuário ou senha inválidos." };
  }

  // 3. Login bem-sucedido: limpa contador de tentativas e cria sessão
  clearRateLimit(ip);

  await createSession({
    userId: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  });

  redirect("/dashboard");
}

// ─── Logout ───────────────────────────────────────────────────────────────────
export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/login");
}

