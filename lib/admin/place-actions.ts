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
    priceType?: string;
    minDaysBetweenReservations?: string;
    ownerId?: string;
  };
} | null;

export async function createPlaceAction(_prev: PlaceFormState, formData: FormData): Promise<PlaceFormState> {
  await requirePermission("LOCAIS_GERENCIAR");

  const name = (formData.get("name") as string)?.trim();
  const address = (formData.get("address") as string)?.trim();
  const maxCapacity = parseInt(formData.get("maxCapacity") as string, 10);
  const priceInput = parseFloat((formData.get("price") as string)?.replace(",", ".") || "0");
  const price = Math.round(priceInput * 100);
  const priceType = (formData.get("priceType") as string) === "HOURLY" ? "HOURLY" : "DAILY";
  const minDaysStr = formData.get("minDaysBetweenReservations") as string;
  const minDaysBetweenReservations = minDaysStr ? parseInt(minDaysStr, 10) : 0;
  const ownerId = (formData.get("ownerId") as string)?.trim();
  const active = formData.get("active") === "true";

  const fieldErrors: NonNullable<PlaceFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (!address) fieldErrors.address = "Endereço é obrigatório.";
  if (isNaN(maxCapacity) || maxCapacity <= 0) fieldErrors.maxCapacity = "Capacidade inválida.";
  if (isNaN(price) || price < 0) fieldErrors.price = "Valor inválido.";
  if (isNaN(minDaysBetweenReservations) || minDaysBetweenReservations < 0) fieldErrors.minDaysBetweenReservations = "Intervalo inválido.";
  if (!ownerId) fieldErrors.ownerId = "Proprietário é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await placeRepository.create({
      name,
      address,
      maxCapacity,
      price,
      priceType,
      minDaysBetweenReservations,
      ownerId,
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
  const priceType = (formData.get("priceType") as string) === "HOURLY" ? "HOURLY" : "DAILY";
  const minDaysStr = formData.get("minDaysBetweenReservations") as string;
  const minDaysBetweenReservations = minDaysStr ? parseInt(minDaysStr, 10) : 0;
  const ownerId = (formData.get("ownerId") as string)?.trim();
  const active = formData.get("active") === "true";

  const fieldErrors: NonNullable<PlaceFormState>["fieldErrors"] = {};
  if (!name) fieldErrors.name = "Nome é obrigatório.";
  if (!address) fieldErrors.address = "Endereço é obrigatório.";
  if (isNaN(maxCapacity) || maxCapacity <= 0) fieldErrors.maxCapacity = "Capacidade inválida.";
  if (isNaN(price) || price < 0) fieldErrors.price = "Valor inválido.";
  if (isNaN(minDaysBetweenReservations) || minDaysBetweenReservations < 0) fieldErrors.minDaysBetweenReservations = "Intervalo inválido.";
  if (!ownerId) fieldErrors.ownerId = "Proprietário é obrigatório.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await placeRepository.update(id, {
      name,
      address,
      maxCapacity,
      price,
      priceType,
      minDaysBetweenReservations,
      ownerId,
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
