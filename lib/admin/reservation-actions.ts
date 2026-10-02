"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import { requirePermission } from "@/lib/auth/guards";
import type { Reservation } from "@/lib/db/schema";

export type ReservationFormState = {
  error?: string;
  fieldErrors?: {
    placeId?: string;
    customerId?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    paymentStatus?: string;
    amount?: string;
  };
} | null;

export async function createReservationAction(_prev: ReservationFormState, formData: FormData): Promise<ReservationFormState> {
  await requirePermission("RESERVAS_GERENCIAR");

  const placeId = (formData.get("placeId") as string)?.trim();
  const customerId = (formData.get("customerId") as string)?.trim();
  const date = (formData.get("date") as string)?.trim();
  const startTime = (formData.get("startTime") as string)?.trim();
  const endTime = (formData.get("endTime") as string)?.trim();
  
  const status = formData.get("status") as Reservation["status"];
  const paymentStatus = formData.get("paymentStatus") as Reservation["paymentStatus"];
  
  const amountInput = parseFloat((formData.get("amount") as string)?.replace(",", ".") || "0");
  const amount = Math.round(amountInput * 100);
  
  const notes = (formData.get("notes") as string)?.trim() || null;

  const fieldErrors: NonNullable<ReservationFormState>["fieldErrors"] = {};
  if (!placeId) fieldErrors.placeId = "Selecione um local.";
  if (!customerId) fieldErrors.customerId = "Selecione um cliente.";
  if (!date) fieldErrors.date = "A data é obrigatória.";
  if (!startTime) fieldErrors.startTime = "A hora de início é obrigatória.";
  if (!endTime) fieldErrors.endTime = "A hora de término é obrigatória.";
  if (isNaN(amount) || amount < 0) fieldErrors.amount = "Valor inválido.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await reservationRepository.create({
      placeId,
      customerId,
      date,
      startTime,
      endTime,
      status: status || "PENDENTE",
      paymentStatus: paymentStatus || "PENDENTE",
      amount,
      notes,
    });
  } catch (error) {
    return { error: "Erro ao cadastrar reserva." };
  }

  revalidatePath("/dashboard/reservations");
  redirect("/dashboard/reservations");
}

export async function updateReservationAction(id: string, _prev: ReservationFormState, formData: FormData): Promise<ReservationFormState> {
  await requirePermission("RESERVAS_GERENCIAR");

  const placeId = (formData.get("placeId") as string)?.trim();
  const customerId = (formData.get("customerId") as string)?.trim();
  const date = (formData.get("date") as string)?.trim();
  const startTime = (formData.get("startTime") as string)?.trim();
  const endTime = (formData.get("endTime") as string)?.trim();
  
  const status = formData.get("status") as Reservation["status"];
  const paymentStatus = formData.get("paymentStatus") as Reservation["paymentStatus"];
  
  const amountInput = parseFloat((formData.get("amount") as string)?.replace(",", ".") || "0");
  const amount = Math.round(amountInput * 100);
  
  const notes = (formData.get("notes") as string)?.trim() || null;

  const fieldErrors: NonNullable<ReservationFormState>["fieldErrors"] = {};
  if (!placeId) fieldErrors.placeId = "Selecione um local.";
  if (!customerId) fieldErrors.customerId = "Selecione um cliente.";
  if (!date) fieldErrors.date = "A data é obrigatória.";
  if (!startTime) fieldErrors.startTime = "A hora de início é obrigatória.";
  if (!endTime) fieldErrors.endTime = "A hora de término é obrigatória.";
  if (isNaN(amount) || amount < 0) fieldErrors.amount = "Valor inválido.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    await reservationRepository.update(id, {
      placeId,
      customerId,
      date,
      startTime,
      endTime,
      status: status || "PENDENTE",
      paymentStatus: paymentStatus || "PENDENTE",
      amount,
      notes,
    });
  } catch (error) {
    return { error: "Erro ao atualizar reserva." };
  }

  revalidatePath("/dashboard/reservations");
  redirect("/dashboard/reservations");
}

export async function deleteReservationAction(id: string) {
  await requirePermission("RESERVAS_GERENCIAR");
  await reservationRepository.delete(id);
  revalidatePath("/dashboard/reservations");
}
