import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type User, type UserRole } from "@/lib/db/schema";

export type PublicUser = Omit<User, "password">;

export const userRepository = {
  async findByUsername(username: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    return result[0] ?? null;
  },

  async findById(id: string): Promise<PublicUser | null> {
    const result = await db
      .select({
        id: users.id,
        username: users.username,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return result[0] ?? null;
  },

  async findAll(): Promise<PublicUser[]> {
    return db
      .select({
        id: users.id,
        username: users.username,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .orderBy(users.name);
  },

  async create(data: {
    username: string;
    password: string;
    name: string;
    role?: UserRole;
  }): Promise<PublicUser> {
    const result = await db
      .insert(users)
      .values(data)
      .returning({
        id: users.id,
        username: users.username,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });
    return result[0];
  },

  async update(
    id: string,
    data: Partial<{
      name: string;
      password: string;
      role: UserRole;
      active: boolean;
    }>
  ): Promise<PublicUser> {
    const result = await db
      .update(users)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        username: users.username,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });
    return result[0];
  },

  async delete(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  },
};

