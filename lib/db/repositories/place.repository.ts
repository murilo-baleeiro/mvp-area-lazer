import { eq, desc, isNull, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { places, owners, type Place, type NewPlace } from "@/lib/db/schema";

export type PlaceWithOwner = Place & {
  ownerName: string;
  ownerPhone: string;
};

export const placeRepository = {
  async findAll(): Promise<PlaceWithOwner[]> {
    const result = await db
      .select({
        place: places,
        ownerName: owners.name,
        ownerPhone: owners.phone,
      })
      .from(places)
      .innerJoin(owners, eq(places.ownerId, owners.id))
      .where(and(isNull(places.deletedAt), isNull(owners.deletedAt)))
      .orderBy(desc(places.createdAt));
      
    return result.map(r => ({
      ...r.place,
      ownerName: r.ownerName,
      ownerPhone: r.ownerPhone
    }));
  },

  async findById(id: string): Promise<Place | null> {
    const result = await db.select().from(places).where(and(eq(places.id, id), isNull(places.deletedAt))).limit(1);
    return result[0] || null;
  },

  async create(data: Omit<NewPlace, "id" | "createdAt" | "updatedAt">): Promise<Place> {
    const [place] = await db.insert(places).values(data).returning();
    return place;
  },

  async update(id: string, data: Partial<Omit<NewPlace, "id" | "createdAt" | "updatedAt">>): Promise<Place> {
    const [place] = await db
      .update(places)
      .set({ ...data, updatedAt: sql`(datetime('now'))` })
      .where(and(eq(places.id, id), isNull(places.deletedAt)))
      .returning();
    return place;
  },

  async delete(id: string): Promise<void> {
    await db.update(places).set({ deletedAt: sql`(datetime('now'))` }).where(eq(places.id, id));
  },
};
