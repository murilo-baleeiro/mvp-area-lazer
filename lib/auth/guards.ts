import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "./session";
import type { Permission } from "./permissions";
import { ALL_PERMISSIONS } from "./permissions";
import { userRepository } from "@/lib/db/repositories/user.repository";

// ─── Helpers internos ─────────────────────────────────────────────────────────

/**
 * Garante que o usuário está autenticado.
 * Redireciona para /login se não estiver.
 * Retorna a sessão para uso pelo chamador.
 */
export async function requireAuth() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Garante que o usuário está autenticado e é ADMIN.
 * Redireciona para /dashboard se não for.
 *
 * IMPORTANTE: Revalida o role contra o banco antes de confiar no JWT.
 * Isso garante que um usuário cujo role foi rebaixado não continue como
 * ADMIN até o JWT expirar (proteção contra privilege lingering).
 *
 * Retorna a sessão para uso pelo chamador.
 */
export async function requireAdmin() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  // Revalida o role no banco — o JWT pode estar desatualizado se o role
  // foi alterado após o login. Isto é a proteção central contra sessions
  // de sessões que foram atualizadas mas cujo cookie ainda é válido.
  const dbUser = await userRepository.findById(session.userId);
  if (!dbUser || !dbUser.active || dbUser.role !== "ADMIN") {
    redirect("/dashboard");
  }

  return session;
}

/**
 * Retorna todas as permissões efetivas do usuário logado.
 * Admin tem todas as permissões. Operadores têm todas as permissões
 * (simplificado — sem grupos de acesso).
 */
export async function getMyPermissions(): Promise<Permission[]> {
  const session = await getSession();
  if (!session) return [];
  return ALL_PERMISSIONS;
}

/**
 * Verifica se o usuário logado tem uma permissão específica.
 * Revalida o status ativo do usuário no banco antes de conceder acesso.
 */
export async function hasPermission(permission: Permission): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;

  // Revalida que o usuário ainda está ativo no banco
  const dbUser = await userRepository.findById(session.userId);
  if (!dbUser || !dbUser.active) return false;

  // Admin e Operator têm acesso a tudo (sem grupos de acesso)
  return true;
}

/**
 * Garante que o usuário tem a permissão. Redireciona se não tiver.
 * Redireciona para /login se não autenticado; para /dashboard se não tiver permissão.
 */
export async function requirePermission(permission: Permission) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const allowed = await hasPermission(permission);
  if (!allowed) {
    redirect("/dashboard");
  }
}
