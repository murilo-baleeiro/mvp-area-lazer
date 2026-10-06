import { eq, desc, isNull, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { customers, type Customer, type NewCustomer } from "@/lib/db/schema";

export const customerRepository = {
  async findAll(): Promise<Customer[]> {
    return db.select().from(customers).where(isNull(customers.deletedAt)).orderBy(desc(customers.createdAt));
  },

  async findById(id: string): Promise<Customer | null> {
    const result = await db.select().from(customers).where(and(eq(customers.id, id), isNull(customers.deletedAt))).limit(1);
    return result[0] || null;
  },

  async findByPhone(phone: string): Promise<Customer | null> {
    const result = await db.select().from(customers).where(and(eq(customers.phone, phone), isNull(customers.deletedAt))).limit(1);
    return result[0] || null;
  },

  async create(data: Omit<NewCustomer, "id" | "createdAt" | "updatedAt">): Promise<Customer> {
    const [customer] = await db.insert(customers).values(data).returning();
    return customer;
  },

  async update(id: string, data: Partial<Omit<NewCustomer, "id" | "createdAt" | "updatedAt">>): Promise<Customer> {
    const [customer] = await db
      .update(customers)
      .set({ ...data, updatedAt: sql`(datetime('now'))` })
      .where(and(eq(customers.id, id), isNull(customers.deletedAt)))
      .returning();
    return customer;
  },

  async delete(id: string): Promise<void> {
    await db.update(customers).set({ deletedAt: sql`(datetime('now'))` }).where(eq(customers.id, id));
  },
};
