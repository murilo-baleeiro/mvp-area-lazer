import { eq, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { places, type Place, type NewPlace } from "@/lib/db/schema";

export const placeRepository = {
  async findAll(): Promise<Place[]> {
    return db.select().from(places).orderBy(desc(places.createdAt));
  },

  async findById(id: string): Promise<Place | null> {
    const result = await db.select().from(places).where(eq(places.id, id)).limit(1);
    return result[0] || null;
  },

  async create(data: Omit<NewPlace, "id" | "createdAt" | "updatedAt">): Promise<Place> {
    const [place] = await db.insert(places).values(data).returning();
    return place;
  },

  async update(id: string, data: Partial<Omit<NewPlace, "id" | "createdAt" | "updatedAt">>): Promise<Place> {
    const [place] = await db
      .update(places)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(places.id, id))
      .returning();
    return place;
  },

  async delete(id: string): Promise<void> {
    await db.delete(places).where(eq(places.id, id));
  },
};
