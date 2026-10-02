import { eq, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { customers, type Customer, type NewCustomer } from "@/lib/db/schema";

export const customerRepository = {
  async findAll(): Promise<Customer[]> {
    return db.select().from(customers).orderBy(desc(customers.createdAt));
  },

  async findById(id: string): Promise<Customer | null> {
    const result = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return result[0] || null;
  },

  async create(data: Omit<NewCustomer, "id" | "createdAt" | "updatedAt">): Promise<Customer> {
    const [customer] = await db.insert(customers).values(data).returning();
    return customer;
  },

  async update(id: string, data: Partial<Omit<NewCustomer, "id" | "createdAt" | "updatedAt">>): Promise<Customer> {
    const [customer] = await db
      .update(customers)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(customers.id, id))
      .returning();
    return customer;
  },

  async delete(id: string): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  },
};
