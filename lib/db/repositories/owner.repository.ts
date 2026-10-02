import { eq, desc, isNull, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { owners, type Owner, type NewOwner } from "@/lib/db/schema";

export const ownerRepository = {
  async findAll(): Promise<Owner[]> {
    return db.select().from(owners).where(isNull(owners.deletedAt)).orderBy(desc(owners.createdAt));
  },

  async findById(id: string): Promise<Owner | null> {
    const result = await db.select().from(owners).where(and(eq(owners.id, id), isNull(owners.deletedAt))).limit(1);
    return result[0] || null;
  },

  async create(data: Omit<NewOwner, "id" | "createdAt" | "updatedAt">): Promise<Owner> {
    const [owner] = await db.insert(owners).values(data).returning();
    return owner;
  },

  async update(id: string, data: Partial<Omit<NewOwner, "id" | "createdAt" | "updatedAt">>): Promise<Owner> {
    const [owner] = await db
      .update(owners)
      .set({ ...data, updatedAt: sql`(datetime('now'))` })
      .where(and(eq(owners.id, id), isNull(owners.deletedAt)))
      .returning();
    return owner;
  },

  async delete(id: string): Promise<void> {
    await db.update(owners).set({ deletedAt: sql`(datetime('now'))` }).where(eq(owners.id, id));
  },
};
