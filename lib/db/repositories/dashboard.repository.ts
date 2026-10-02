import { db } from "@/lib/db";
import { sql, eq, and, gte } from "drizzle-orm";
import { places, customers, reservations } from "@/lib/db/schema";
import type { ReservationWithDetails } from "./reservation.repository";

export const dashboardRepository = {
  async getMetrics() {
    const [placesRes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(places)
      .where(eq(places.active, true));
      
    const [customersRes] = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers);
      
    // Pegar o primeiro dia do mês atual no formato YYYY-MM-DD
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];
      
    const [reservationsRes] = await db
      .select({ 
        count: sql<number>`count(*)`,
        revenue: sql<number>`sum(${reservations.amount})`
      })
      .from(reservations)
      .where(
        and(
          gte(reservations.date, startOfMonth),
          sql`${reservations.status} != 'CANCELADA'`
        )
      );

    return {
      activePlaces: placesRes.count || 0,
      totalCustomers: customersRes.count || 0,
      reservationsThisMonth: reservationsRes.count || 0,
      revenueThisMonth: reservationsRes.revenue || 0,
    };
  },

  async getUpcomingReservations(): Promise<ReservationWithDetails[]> {
    const today = new Date().toISOString().split("T")[0];
    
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
        and(
          gte(reservations.date, today),
          sql`${reservations.status} != 'CANCELADA'`
        )
      )
      .orderBy(reservations.date, reservations.startTime)
      .limit(6);

    return result.map(row => ({
      ...row.reservation,
      placeName: row.placeName,
      customerName: row.customerName,
      customerPhone: row.customerPhone
    }));
  }
};
