"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth/guards";
import { userRepository } from "@/lib/db/repositories/user.repository";
import { groupRepository } from "@/lib/db/repositories/group.repository";
import type { UserRole } from "@/lib/db/schema";

export type UserFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
} | null;

// ─── Criar usuário ────────────────────────────────────────────────────────────
export async function createUserAction(
  _prev: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  await requireAdmin();

  const name = (formData.get("name") as string)?.trim();
  const username = (formData.get("username") as string)?.trim();
  const password = formData.get("password") as string;
  const role = (formData.get("role") as UserRole) ?? "OPERATOR";
  const groupIds = formData.getAll("groupIds") as string[];

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (!username) fieldErrors.username = "Usuário é obrigatório.";
  if (!password || password.length < 6)
    fieldErrors.password = "Senha deve ter ao menos 6 caracteres.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const existing = await userRepository.findByUsername(username);
  if (existing) return { error: "Nome de usuário já está em uso." };

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await userRepository.create({
    name,
    username,
    password: hashedPassword,
    role,
  });

  if (groupIds.length > 0) {
    await groupRepository.setUserGroups(user.id, groupIds);
  }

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
  const role = formData.get("role") as UserRole;
  const active = formData.get("active") === "true";
  const groupIds = formData.getAll("groupIds") as string[];

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (password && password.length < 6)
    fieldErrors.password = "Senha deve ter ao menos 6 caracteres.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const updateData: Parameters<typeof userRepository.update>[1] = {
    name,
    role,
    active,
  };

  if (password) {
    updateData.password = await bcrypt.hash(password, 10);
  }

  await userRepository.update(userId, updateData);
  await groupRepository.setUserGroups(userId, groupIds);

  revalidatePath("/dashboard/admin/users");
  redirect("/dashboard/admin/users");
}

// ─── Excluir usuário ──────────────────────────────────────────────────────────
export async function deleteUserAction(userId: string): Promise<void> {
  await requireAdmin();
  await userRepository.delete(userId);
  revalidatePath("/dashboard/admin/users");
}

