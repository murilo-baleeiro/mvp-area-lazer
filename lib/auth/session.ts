import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type SessionPayload = {
  userId: string;
  username: string;
  name: string;
  role: string;
};

// Nome de cookie opaco — evita revelar tecnologia/estrutura ao atacante
const COOKIE_NAME = "_s";
const SESSION_DURATION_DAYS = 7;
// Renova o cookie se faltar menos do que este limiar para expirar
const REFRESH_THRESHOLD_HOURS = 24;

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET não definido em .env");
  // Garante entropia mínima de 32 bytes (256 bits)
  const encoded = new TextEncoder().encode(secret);
  if (encoded.byteLength < 32) {
    throw new Error(
      "SESSION_SECRET deve ter ao menos 32 bytes de comprimento para garantir segurança adequada."
    );
  }
  return encoded;
}

function cookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    // Em dev (HTTP), false permite o fluxo funcionar localmente.
    // Em produção, DEVE ser true — reforce via HTTPS no servidor.
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax" as const,
    path: "/",
  };
}

export async function encrypt(payload: SessionPayload): Promise<string> {
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  );
  return new SignJWT({ ...payload, expiresAt: expiresAt.toISOString() } as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_DAYS}d`)
    .sign(getSecretKey());
}

export async function decrypt(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    return payload as unknown as SessionPayload;
  } catch {
    // Não logue o token — poderia vazar dados sensíveis em logs
    return null;
  }
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  );
  const token = await encrypt(payload);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, cookieOptions(expiresAt));
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return decrypt(token);
}

/**
 * Renova a expiração do cookie se o usuário ainda estiver ativo e a sessão
 * estiver próxima do vencimento (sliding expiry).
 * Chame isso no middleware ou em layouts protegidos.
 */
export async function refreshSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const payload = await decrypt(token);
  if (!payload) return;

  // Verifica se o token atual expira em menos de REFRESH_THRESHOLD_HOURS
  try {
    const { jwtVerify } = await import("jose");
    const { payload: rawPayload } = await jwtVerify(token!, getSecretKey(), {
      algorithms: ["HS256"],
    });
    const exp = rawPayload.exp as number | undefined;
    if (!exp) return;

    const msUntilExpiry = exp * 1000 - Date.now();
    const thresholdMs = REFRESH_THRESHOLD_HOURS * 60 * 60 * 1000;

    if (msUntilExpiry < thresholdMs) {
      await createSession(payload);
    }
  } catch {
    // Token inválido — não renova
  }
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
