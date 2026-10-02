import { eq, and, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, type User, type UserRole } from "@/lib/db/schema";

export type PublicUser = Omit<User, "password" | "deletedAt">;

export const userRepository = {
  async findByUsername(username: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(and(eq(users.username, username), isNull(users.deletedAt)))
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
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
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
      .where(isNull(users.deletedAt))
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
      .set({ ...data, updatedAt: sql`(datetime('now'))` })
      .where(and(eq(users.id, id), isNull(users.deletedAt)))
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
    await db.update(users).set({ deletedAt: sql`(datetime('now'))` }).where(eq(users.id, id));
  },
};

