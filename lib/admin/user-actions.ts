"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth/guards";
import { getSession } from "@/lib/auth/session";
import { userRepository } from "@/lib/db/repositories/user.repository";
import type { UserRole } from "@/lib/db/schema";

export type UserFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
} | null;

// Custo 12: ~250ms em hardware moderno — adequado contra brute force offline
const BCRYPT_COST = 12;

/**
 * Valida e retorna erros de política de senha.
 * Mínimo: 8 chars, pelo menos 1 letra e 1 número.
 */
function validatePassword(password: string): string | null {
  if (password.length < 8)
    return "Senha deve ter ao menos 8 caracteres.";
  if (!/[a-zA-Z]/.test(password))
    return "Senha deve conter ao menos uma letra.";
  if (!/[0-9]/.test(password))
    return "Senha deve conter ao menos um número.";
  return null;
}

// ─── Criar usuário ────────────────────────────────────────────────────────────
export async function createUserAction(
  _prev: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  await requireAdmin();

  const name = (formData.get("name") as string)?.trim();
  const username = (formData.get("username") as string)?.trim();
  const password = formData.get("password") as string;
  const roleRaw = formData.get("role") as string;

  // ── Validação de enum: rejeita qualquer role fora do conjunto permitido ────
  const VALID_ROLES: UserRole[] = ["ADMIN", "OPERATOR"];
  const role: UserRole = VALID_ROLES.includes(roleRaw as UserRole)
    ? (roleRaw as UserRole)
    : "OPERATOR";

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (!username) fieldErrors.username = "Usuário é obrigatório.";

  if (!password) {
    fieldErrors.password = "Senha é obrigatória.";
  } else {
    const pwError = validatePassword(password);
    if (pwError) fieldErrors.password = pwError;
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const existing = await userRepository.findByUsername(username);
  if (existing) return { error: "Nome de usuário já está em uso." };

  const hashedPassword = await bcrypt.hash(password, BCRYPT_COST);
  await userRepository.create({
    name,
    username,
    password: hashedPassword,
    role,
  });

  revalidatePath("/dashboard/admin/users");
  redirect("/dashboard/admin/users");
}

// ─── Editar usuário ───────────────────────────────────────────────────────────
export async function updateUserAction(
  userId: string,
  _prev: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  await requireAdmin();

  const name = (formData.get("name") as string)?.trim();
  const password = formData.get("password") as string;
  const roleRaw = formData.get("role") as string;
  const active = formData.get("active") === "true";

  // ── Validação de enum: rejeita qualquer role fora do conjunto permitido ────
  const VALID_ROLES: UserRole[] = ["ADMIN", "OPERATOR"];
  const role: UserRole = VALID_ROLES.includes(roleRaw as UserRole)
    ? (roleRaw as UserRole)
    : "OPERATOR";

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";

  if (password) {
    const pwError = validatePassword(password);
    if (pwError) fieldErrors.password = pwError;
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const updateData: Parameters<typeof userRepository.update>[1] = {
    name,
    role,
    active,
  };

  if (password) {
    // Nunca logue a senha — apenas o hash vai ao banco
    updateData.password = await bcrypt.hash(password, BCRYPT_COST);
  }

  await userRepository.update(userId, updateData);

  revalidatePath("/dashboard/admin/users");
  redirect("/dashboard/admin/users");
}

// ─── Excluir usuário ──────────────────────────────────────────────────────────
export async function deleteUserAction(userId: string): Promise<void> {
  const session = await requireAdmin();

  // Impede que o admin exclua a si mesmo
  if (session.userId === userId) {
    throw new Error("Você não pode excluir sua própria conta.");
  }

  await userRepository.delete(userId);
  revalidatePath("/dashboard/admin/users");
}
