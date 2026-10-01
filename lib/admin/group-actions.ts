"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/guards";
import { groupRepository } from "@/lib/db/repositories/group.repository";

export type GroupFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
} | null;

// ─── Criar grupo ──────────────────────────────────────────────────────────────
export async function createGroupAction(
  _prev: GroupFormState,
  formData: FormData
): Promise<GroupFormState> {
  await requireAdmin();

  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const icon = (formData.get("icon") as string) || "Shield";
  const permissions = formData.getAll("permissions") as string[];

  if (!name) return { fieldErrors: { name: "Nome é obrigatório." } };

  try {
    await groupRepository.create({ name, description, icon, permissions });
  } catch {
    return { error: "Nome de grupo já está em uso." };
  }

  revalidatePath("/dashboard/admin/groups");
  redirect("/dashboard/admin/groups");
}

// ─── Editar grupo ─────────────────────────────────────────────────────────────
export async function updateGroupAction(
  groupId: string,
  _prev: GroupFormState,
  formData: FormData
): Promise<GroupFormState> {
  await requireAdmin();

  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const icon = (formData.get("icon") as string) || "Shield";
  const permissions = formData.getAll("permissions") as string[];

  if (!name) return { fieldErrors: { name: "Nome é obrigatório." } };

  try {
    await groupRepository.update(groupId, { name, description, icon, permissions });
  } catch {
    return { error: "Nome de grupo já está em uso." };
  }

  revalidatePath("/dashboard/admin/groups");
  redirect("/dashboard/admin/groups");
}

// ─── Excluir grupo ────────────────────────────────────────────────────────────
export async function deleteGroupAction(groupId: string): Promise<void> {
  await requireAdmin();
  await groupRepository.delete(groupId);
  revalidatePath("/dashboard/admin/groups");
}

