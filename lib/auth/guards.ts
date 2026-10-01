import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "./session";
import type { Permission } from "./permissions";
import { ALL_PERMISSIONS } from "./permissions";
import { groupRepository } from "@/lib/db/repositories/group.repository";

/**
 * Garante que o usuário está autenticado e é ADMIN.
 * Redireciona para /dashboard se não for.
 */
export async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return session;
}

/**
 * Retorna todas as permissões efetivas do usuário logado.
 * Admin tem todas as permissões.
 */
export async function getMyPermissions(): Promise<Permission[]> {
  const session = await getSession();
  if (!session) return [];
  if (session.role === "ADMIN") return ALL_PERMISSIONS;
  return groupRepository.getUserPermissions(session.userId) as Promise<Permission[]>;
}

/**
 * Verifica se o usuário logado tem uma permissão específica.
 */
export async function hasPermission(permission: Permission): Promise<boolean> {
  const session = await getSession();
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  const perms = await groupRepository.getUserPermissions(session.userId);
  return perms.includes(permission);
}

/**
 * Garante que o usuário tem a permissão. Redireciona se não tiver.
 */
export async function requirePermission(permission: Permission) {
  const allowed = await hasPermission(permission);
  if (!allowed) {
    redirect("/dashboard");
  }
}

