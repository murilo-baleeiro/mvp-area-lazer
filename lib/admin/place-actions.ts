"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { placeRepository } from "@/lib/db/repositories/place.repository";
import { requirePermission } from "@/lib/auth/guards";

export type PlaceFormState = {
  error?: string;
  fieldErrors?: {
    name?: string;
    address?: string;
    maxCapacity?: string;
    price?: string;
    ownerName?: string;
    ownerPhone?: string;
  };
} | null;

export async function createPlaceAction(_prev: PlaceFormState, formData: FormData): Promise<PlaceFormState> {
  await requirePermission("LOCAIS_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const address = (formData.get("address") as string)?.trim();
  const maxCapacity = parseInt(formData.get("maxCapacity") as string, 10);
  // price is input as float (e.g. 500.50), store as cents
  const priceInput = parseFloat((formData.get("price") as string)?.replace(",", ".") || "0");
  const price = Math.round(priceInput * 100);
  const ownerName = (formData.get("ownerName") as string)?.trim();
  const ownerPhone = (formData.get("ownerPhone") as string)?.trim();
  const active = formData.get("active") === "true";

  const fieldErrors: NonNullable<PlaceFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (!address) fieldErrors.address = "Endereço é obrigatório.";
  if (isNaN(maxCapacity) || maxCapacity <= 0) fieldErrors.maxCapacity = "Capacidade inválida.";
  if (isNaN(price) || price < 0) fieldErrors.price = "Valor inválido.";
  if (!ownerName) fieldErrors.ownerName = "Nome do proprietário é obrigatório.";
  if (!ownerPhone) fieldErrors.ownerPhone = "Contato do proprietário é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await placeRepository.create({
      name,
      address,
      maxCapacity,
      price,
      ownerName,
      ownerPhone,
      active,
    });
  } catch (error) {
    return { error: "Erro ao cadastrar local." };
  }

  revalidatePath("/dashboard/places");
  redirect("/dashboard/places");
}

export async function updatePlaceAction(id: string, _prev: PlaceFormState, formData: FormData): Promise<PlaceFormState> {
  await requirePermission("LOCAIS_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const address = (formData.get("address") as string)?.trim();
  const maxCapacity = parseInt(formData.get("maxCapacity") as string, 10);
  const priceInput = parseFloat((formData.get("price") as string)?.replace(",", ".") || "0");
  const price = Math.round(priceInput * 100);
  const ownerName = (formData.get("ownerName") as string)?.trim();
  const ownerPhone = (formData.get("ownerPhone") as string)?.trim();
  const active = formData.get("active") === "true";

  const fieldErrors: NonNullable<PlaceFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (!address) fieldErrors.address = "Endereço é obrigatório.";
  if (isNaN(maxCapacity) || maxCapacity <= 0) fieldErrors.maxCapacity = "Capacidade inválida.";
  if (isNaN(price) || price < 0) fieldErrors.price = "Valor inválido.";
  if (!ownerName) fieldErrors.ownerName = "Nome do proprietário é obrigatório.";
  if (!ownerPhone) fieldErrors.ownerPhone = "Contato do proprietário é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await placeRepository.update(id, {
      name,
      address,
      maxCapacity,
      price,
      ownerName,
      ownerPhone,
      active,
    });
  } catch (error) {
    return { error: "Erro ao atualizar local." };
  }

  revalidatePath("/dashboard/places");
  redirect("/dashboard/places");
}

export async function deletePlaceAction(id: string) {
  await requirePermission("LOCAIS_GERENCIAR");
  await placeRepository.delete(id);
  revalidatePath("/dashboard/places");
}
