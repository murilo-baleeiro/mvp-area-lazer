"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ownerRepository } from "@/lib/db/repositories/owner.repository";
import { requirePermission } from "@/lib/auth/guards";

export type OwnerFormState = {
  error?: string;
  fieldErrors?: {
    name?: string;
    phone?: string;
    email?: string;
    document?: string;
  };
  values?: {
    name?: string;
    phone?: string;
    email?: string;
    document?: string;
    notes?: string;
  };
} | null;

export async function createOwnerAction(_prev: OwnerFormState, formData: FormData): Promise<OwnerFormState> {
  await requirePermission("LOCAIS_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const email = (formData.get("email") as string)?.trim() || null;
  const document = (formData.get("document") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;
  const active = formData.get("active") === "true";

  const values = { name, phone, email: email || "", document: document || "", notes: notes || "" };

  const fieldErrors: NonNullable<OwnerFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome do proprietário é obrigatório.";
  if (!phone) fieldErrors.phone = "Telefone é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await ownerRepository.create({
      name,
      phone,
      email,
      document,
      notes,
      active,
    });
  } catch (error: any) {
    if (error?.message?.includes("UNIQUE constraint failed") && error?.message?.includes("phone")) {
      return { error: "Já existe um proprietário com este telefone.", values };
    }
    return { error: "Erro ao cadastrar proprietário: " + (error?.message || "Erro desconhecido"), values };
  }

  revalidatePath("/dashboard/owners");
  redirect("/dashboard/owners");
}

export async function updateOwnerAction(id: string, _prev: OwnerFormState, formData: FormData): Promise<OwnerFormState> {
  await requirePermission("LOCAIS_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const email = (formData.get("email") as string)?.trim() || null;
  const document = (formData.get("document") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;
  const active = formData.get("active") === "true";

  const values = { name, phone, email: email || "", document: document || "", notes: notes || "" };

  const fieldErrors: NonNullable<OwnerFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome do proprietário é obrigatório.";
  if (!phone) fieldErrors.phone = "Telefone é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await ownerRepository.update(id, {
      name,
      phone,
      email,
      document,
      notes,
      active,
    });
  } catch (error: any) {
    if (error?.message?.includes("UNIQUE constraint failed") && error?.message?.includes("phone")) {
      return { error: "Já existe outro proprietário com este telefone.", values };
    }
    return { error: "Erro ao atualizar proprietário: " + (error?.message || "Erro desconhecido"), values };
  }

  revalidatePath("/dashboard/owners");
  redirect("/dashboard/owners");
}

export async function deleteOwnerAction(id: string) {
  await requirePermission("LOCAIS_GERENCIAR");
  await ownerRepository.delete(id);
  revalidatePath("/dashboard/owners");
}
