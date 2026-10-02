import { eq, desc, isNull, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { reservations, places, customers, type Reservation, type NewReservation } from "@/lib/db/schema";

export type ReservationWithDetails = Reservation & {
  placeName: string;
  customerName: string;
  customerPhone: string;
};

export const reservationRepository = {
  async findAllWithDetails(): Promise<ReservationWithDetails[]> {
    const result = await db
      .select({
        reservation: reservations,
        placeName: places.name,
        customerName: customers.name,
        customerPhone: customers.phone,
      })
      .from(reservations)
      .innerJoin(places, eq(reservations.placeId, places.id))
      .innerJoin(customers, eq(reservations.customerId, customers.id))
      .where(isNull(reservations.deletedAt))
      .orderBy(desc(reservations.startDate), desc(reservations.startTime));

    return result.map((row) => ({
      ...row.reservation,
      placeName: row.placeName,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
    }));
  },

  async findAllByDateRange(startDate: string, endDate: string): Promise<ReservationWithDetails[]> {
    const result = await db
      .select({
        reservation: reservations,
        placeName: places.name,
        customerName: customers.name,
        customerPhone: customers.phone,
      })
      .from(reservations)
      .innerJoin(places, eq(reservations.placeId, places.id))
      .innerJoin(customers, eq(reservations.customerId, customers.id))
      .where(
        sql`(${reservations.startDate} <= ${endDate} AND ${reservations.endDate} >= ${startDate}) AND ${reservations.deletedAt} IS NULL`
      )
      .orderBy(desc(reservations.startDate), desc(reservations.startTime));

    return result.map((row) => ({
      ...row.reservation,
      placeName: row.placeName,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
    }));
  },

  async findById(id: string): Promise<Reservation | null> {
    const result = await db.select().from(reservations).where(and(eq(reservations.id, id), isNull(reservations.deletedAt))).limit(1);
    return result[0] || null;
  },

  async findAllActiveByPlaceId(placeId: string): Promise<Reservation[]> {
    return await db
      .select()
      .from(reservations)
      .where(
        sql`${reservations.placeId} = ${placeId} AND ${reservations.status} != 'CANCELADA' AND ${reservations.deletedAt} IS NULL`
      );
  },

  async create(data: Omit<NewReservation, "id" | "createdAt" | "updatedAt">): Promise<Reservation> {
    const [reservation] = await db.insert(reservations).values(data).returning();
    return reservation;
  },

  async update(
    id: string,
    data: Partial<Omit<NewReservation, "id" | "createdAt" | "updatedAt">>,
  ): Promise<Reservation> {
    const [reservation] = await db
      .update(reservations)
      .set({ ...data, updatedAt: sql`(datetime('now'))` })
      .where(and(eq(reservations.id, id), isNull(reservations.deletedAt)))
      .returning();
    return reservation;
  },

  async delete(id: string): Promise<void> {
    await db.update(reservations).set({ deletedAt: sql`(datetime('now'))` }).where(eq(reservations.id, id));
  },
};
