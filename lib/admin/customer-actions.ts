"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { customerRepository } from "@/lib/db/repositories/customer.repository";
import { requirePermission } from "@/lib/auth/guards";

export type CustomerFormState = {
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

export async function createCustomerAction(_prev: CustomerFormState, formData: FormData): Promise<CustomerFormState> {
  await requirePermission("CLIENTES_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const email = (formData.get("email") as string)?.trim() || null;
  const document = (formData.get("document") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;

  const values = { name, phone, email: email || "", document: document || "", notes: notes || "" };

  const fieldErrors: NonNullable<CustomerFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome do cliente é obrigatório.";
  if (!phone) fieldErrors.phone = "Telefone (WhatsApp) é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await customerRepository.create({
      name,
      phone,
      email,
      document,
      notes,
    });
  } catch (error: any) {
    if (error?.message?.includes("UNIQUE constraint failed") && error?.message?.includes("phone")) {
      return { error: "Já existe um cliente cadastrado com este telefone.", values };
    }
    return { error: "Erro ao cadastrar cliente: " + (error?.message || "Erro desconhecido"), values };
  }

  revalidatePath("/dashboard/customers");
  redirect("/dashboard/customers");
}

export async function updateCustomerAction(id: string, _prev: CustomerFormState, formData: FormData): Promise<CustomerFormState> {
  await requirePermission("CLIENTES_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const email = (formData.get("email") as string)?.trim() || null;
  const document = (formData.get("document") as string)?.trim() || null;
  const notes = (formData.get("notes") as string)?.trim() || null;

  const values = { name, phone, email: email || "", document: document || "", notes: notes || "" };

  const fieldErrors: NonNullable<CustomerFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome do cliente é obrigatório.";
  if (!phone) fieldErrors.phone = "Telefone (WhatsApp) é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await customerRepository.update(id, {
      name,
      phone,
      email,
      document,
      notes,
    });
  } catch (error: any) {
    if (error?.message?.includes("UNIQUE constraint failed") && error?.message?.includes("phone")) {
      return { error: "Já existe outro cliente cadastrado com este telefone.", values };
    }
    return { error: "Erro ao atualizar cliente: " + (error?.message || "Erro desconhecido"), values };
  }

  revalidatePath("/dashboard/customers");
  redirect("/dashboard/customers");
}

export async function deleteCustomerAction(id: string) {
  await requirePermission("CLIENTES_GERENCIAR");
  await customerRepository.delete(id);
  revalidatePath("/dashboard/customers");
}
