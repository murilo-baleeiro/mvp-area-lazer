import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { chats, customers, reservations, places } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const chatId = searchParams.get("chatId");
  if (!chatId) {
    return NextResponse.json({ error: "chatId não fornecido." }, { status: 400 });
  }

  try {
    // Buscar o chat para pegar o telefone
    const chatRecord = await db.select().from(chats).where(eq(chats.id, chatId)).limit(1);
    if (!chatRecord || chatRecord.length === 0 || !chatRecord[0].phone) {
      return NextResponse.json({ error: "Chat não encontrado ou sem telefone." }, { status: 404 });
    }

    const phone = chatRecord[0].phone;

    // Buscar o cliente pelo telefone
    const customerRecord = await db.select().from(customers).where(eq(customers.phone, phone)).limit(1);
    if (!customerRecord || customerRecord.length === 0) {
      return NextResponse.json({ error: "Cliente não encontrado para este chat." }, { status: 404 });
    }

    const customerId = customerRecord[0].id;

    // Buscar as reservas do cliente, ordenadas pela mais recente
    const customerReservations = await db.select({
      id: reservations.id,
      startDate: reservations.startDate,
      endDate: reservations.endDate,
      startTime: reservations.startTime,
      endTime: reservations.endTime,
      status: reservations.status,
      paymentStatus: reservations.paymentStatus,
      amount: reservations.amount,
      placeName: places.name,
      placeAddress: places.address
    })
    .from(reservations)
    .innerJoin(places, eq(reservations.placeId, places.id))
    .where(eq(reservations.customerId, customerId))
    .orderBy(desc(reservations.createdAt));

    return NextResponse.json({ reservations: customerReservations });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erro interno." }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";
