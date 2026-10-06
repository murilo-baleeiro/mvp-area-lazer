"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { reservationRepository } from "@/lib/db/repositories/reservation.repository";
import { placeRepository } from "@/lib/db/repositories/place.repository";
import { requirePermission } from "@/lib/auth/guards";
import type { Reservation } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { owners, customers, outboundMessages } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export type ReservationFormState = {
  error?: string;
  fieldErrors?: {
    placeId?: string;
    customerId?: string;
    startDate?: string;
    endDate?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    paymentStatus?: string;
    amount?: string;
  };
  values?: any;
} | null;

export async function createReservationAction(_prev: ReservationFormState, formData: FormData): Promise<ReservationFormState> {
  await requirePermission("RESERVAS_GERENCIAR");

  const placeId = (formData.get("placeId") as string)?.trim();
  const customerId = (formData.get("customerId") as string)?.trim();
  const startDate = (formData.get("startDate") as string)?.trim();
  const endDate = (formData.get("endDate") as string)?.trim() || startDate; // Fallback to startDate if single day
  const startTime = (formData.get("startTime") as string)?.trim();
  const endTime = (formData.get("endTime") as string)?.trim();
  
  const status = formData.get("status") as Reservation["status"];
  const paymentStatus = formData.get("paymentStatus") as Reservation["paymentStatus"];
  
  const amountInput = parseFloat((formData.get("amount") as string)?.replace(",", ".") || "0");
  const amount = Math.round(amountInput * 100);
  
  const notes = (formData.get("notes") as string)?.trim() || null;

  const values = {
    placeId, customerId, startDate, endDate, startTime, endTime, status, paymentStatus, amount: amountInput * 100, notes
  };

  const fieldErrors: NonNullable<ReservationFormState>["fieldErrors"] = {};
  if (!placeId) fieldErrors.placeId = "Selecione um local.";
  if (!customerId) fieldErrors.customerId = "Selecione um cliente.";
  if (!startDate) fieldErrors.startDate = "A data de início é obrigatória.";
  if (!endDate) fieldErrors.endDate = "A data de término é obrigatória.";
  if (!startTime) fieldErrors.startTime = "A hora de início é obrigatória.";
  if (!endTime) fieldErrors.endTime = "A hora de término é obrigatória.";
  if (isNaN(amount) || amount < 0) fieldErrors.amount = "Valor inválido.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const place = await placeRepository.findById(placeId);
  if (!place) {
    return { error: "Local selecionado não existe.", values };
  }

  const newStart = new Date(`${startDate}T${startTime}:00Z`).getTime();
  const newEnd = new Date(`${endDate}T${endTime}:00Z`).getTime();

  if (newStart >= newEnd) {
    return { error: "A data/hora de término deve ser posterior à de início.", values };
  }

  const activeReservations = await reservationRepository.findAllActiveByPlaceId(placeId);
  const minGapMs = place.minDaysBetweenReservations * 24 * 60 * 60 * 1000;

  for (const res of activeReservations) {
    const existingStart = new Date(`${res.startDate}T${res.startTime}:00Z`).getTime();
    const existingEnd = new Date(`${res.endDate}T${res.endTime}:00Z`).getTime();
    
    const exclusionStart = existingStart - minGapMs;
    const exclusionEnd = existingEnd + minGapMs;

    if (newStart < exclusionEnd && newEnd > exclusionStart) {
      const formattedEndDate = new Date(`${res.endDate}T12:00:00Z`).toLocaleDateString("pt-BR");
      const baseMsg = `Conflito! Uma reserva existente vai até ${formattedEndDate} às ${res.endTime}.`;
      if (place.minDaysBetweenReservations > 0) {
        return { error: `${baseMsg} Além disso, o local exige intervalo de ${place.minDaysBetweenReservations} dia(s).`, values };
      }
      return { error: baseMsg, values };
    }
  }

  try {
    await reservationRepository.create({
      placeId,
      customerId,
      startDate: startDate!,
      endDate: endDate!,
      startTime: startTime!,
      endTime: endTime!,
      status: status || "PENDENTE",
      paymentStatus: paymentStatus || "PENDENTE",
      amount,
      notes,
    });

    const customerRecord = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
    const ownerRecord = await db.select().from(owners).where(eq(owners.id, place.ownerId)).limit(1);

    if (ownerRecord.length > 0 && customerRecord.length > 0) {
      const formatCurrency = (val: any) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val / 100);
      const formatDate = (dateStr: any) => dateStr.split('-').reverse().join('/');
      
      const owner = ownerRecord[0];
      const customer = customerRecord[0];

      const msg = `🎊 *Nova Reserva Realizada!*\n\nOlá ${owner.name}, uma nova locação foi agendada para o seu espaço!\n\n🏡 *Local:* ${place.name}\n👤 *Cliente:* ${customer.name}\n📅 *Data:* ${formatDate(startDate!)} a ${formatDate(endDate!)}\n⏰ *Horário:* ${startTime} às ${endTime}\n💰 *Valor Acordado:* ${formatCurrency(amount)}\n\n🔑 *Atenção:* Por favor, organize a entrega das chaves ou o acesso ao local para o cliente nas datas e horários estipulados.\n\nQualquer dúvida, fale com a equipe!`;

      let cleanPhone = owner.phone.replace(/\D/g, "");
      if (cleanPhone.length <= 11) {
          cleanPhone = "55" + cleanPhone;
      }
      const finalChatId = cleanPhone + "@c.us";

      await db.insert(outboundMessages).values({
        chatId: finalChatId,
        body: msg
      });

      // Also notify the customer with their reservation confirmation
      if (customer.phone) {
        let customerCleanPhone = customer.phone.replace(/\D/g, "");
        if (customerCleanPhone.length <= 11) {
          customerCleanPhone = "55" + customerCleanPhone;
        }
        const customerChatId = customerCleanPhone + "@c.us";

        const customerMsg = `✅ *Reserva Confirmada!*\n\nOlá ${customer.name}! Passando para confirmar os detalhes da sua reserva conosco:\n\n🏡 *Local:* ${place.name}\n📍 *Endereço:* ${place.address}\n📅 *Data:* ${formatDate(startDate!)} a ${formatDate(endDate!)}\n⏰ *Horário:* ${startTime} às ${endTime}\n💰 *Valor Acordado:* ${formatCurrency(amount)}\n\nQualquer dúvida, estamos à disposição!`;

        await db.insert(outboundMessages).values({
          chatId: customerChatId,
          body: customerMsg
        });
      }
    }

  } catch (error) {
    return { error: "Erro ao cadastrar reserva.", values };
  }

  revalidatePath("/dashboard/reservations");
  redirect("/dashboard/reservations");
}

export async function updateReservationAction(id: string, _prev: ReservationFormState, formData: FormData): Promise<ReservationFormState> {
  await requirePermission("RESERVAS_GERENCIAR");

  const placeId = (formData.get("placeId") as string)?.trim();
  const customerId = (formData.get("customerId") as string)?.trim();
  const startDate = (formData.get("startDate") as string)?.trim();
  const endDate = (formData.get("endDate") as string)?.trim() || startDate;
  const startTime = (formData.get("startTime") as string)?.trim();
  const endTime = (formData.get("endTime") as string)?.trim();
  
  const status = formData.get("status") as Reservation["status"];
  const paymentStatus = formData.get("paymentStatus") as Reservation["paymentStatus"];
  
  const amountInput = parseFloat((formData.get("amount") as string)?.replace(",", ".") || "0");
  const amount = Math.round(amountInput * 100);
  
  const notes = (formData.get("notes") as string)?.trim() || null;

  const values = {
    placeId, customerId, startDate, endDate, startTime, endTime, status, paymentStatus, amount: amountInput * 100, notes
  };

  const fieldErrors: NonNullable<ReservationFormState>["fieldErrors"] = {};
  if (!placeId) fieldErrors.placeId = "Selecione um local.";
  if (!customerId) fieldErrors.customerId = "Selecione um cliente.";
  if (!startDate) fieldErrors.startDate = "A data de início é obrigatória.";
  if (!endDate) fieldErrors.endDate = "A data de término é obrigatória.";
  if (!startTime) fieldErrors.startTime = "A hora de início é obrigatória.";
  if (!endTime) fieldErrors.endTime = "A hora de término é obrigatória.";
  if (isNaN(amount) || amount < 0) fieldErrors.amount = "Valor inválido.";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  const place = await placeRepository.findById(placeId);
  if (!place) {
    return { error: "Local selecionado não existe.", values };
  }

  const newStart = new Date(`${startDate}T${startTime}:00Z`).getTime();
  const newEnd = new Date(`${endDate}T${endTime}:00Z`).getTime();
  
  if (newStart >= newEnd) {
    return { error: "A data/hora de término deve ser posterior à de início.", values };
  }

  const activeReservations = await reservationRepository.findAllActiveByPlaceId(placeId);
  const minGapMs = place.minDaysBetweenReservations * 24 * 60 * 60 * 1000;

  for (const res of activeReservations) {
    if (res.id === id) continue; // skip self when updating
    
    const existingStart = new Date(`${res.startDate}T${res.startTime}:00Z`).getTime();
    const existingEnd = new Date(`${res.endDate}T${res.endTime}:00Z`).getTime();
    
    const exclusionStart = existingStart - minGapMs;
    const exclusionEnd = existingEnd + minGapMs;

    if (newStart < exclusionEnd && newEnd > exclusionStart) {
      const formattedEndDate = new Date(`${res.endDate}T12:00:00Z`).toLocaleDateString("pt-BR");
      const baseMsg = `Conflito! Uma reserva existente vai até ${formattedEndDate} às ${res.endTime}.`;
      if (place.minDaysBetweenReservations > 0) {
        return { error: `${baseMsg} Além disso, o local exige intervalo de ${place.minDaysBetweenReservations} dia(s).`, values };
      }
      return { error: baseMsg, values };
    }
  }

  try {
    await reservationRepository.update(id, {
      placeId,
      customerId,
      startDate: startDate!,
      endDate: endDate!,
      startTime: startTime!,
      endTime: endTime!,
      status: status || "PENDENTE",
      paymentStatus: paymentStatus || "PENDENTE",
      amount,
      notes,
    });
  } catch (error) {
    return { error: "Erro ao atualizar reserva.", values };
  }

  revalidatePath("/dashboard/reservations");
  redirect("/dashboard/reservations");
}

export async function deleteReservationAction(id: string) {
  await requirePermission("RESERVAS_GERENCIAR");
  await reservationRepository.delete(id);
  revalidatePath("/dashboard/reservations");
}


