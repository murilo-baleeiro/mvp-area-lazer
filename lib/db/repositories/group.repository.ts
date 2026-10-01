import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  groups,
  groupPermissions,
  userGroups,
  type Group,
  type NewGroup,
} from "@/lib/db/schema";

export type GroupWithPermissions = Group & { permissions: string[] };

export const groupRepository = {
  async findAll(): Promise<GroupWithPermissions[]> {
    const allGroups = await db.select().from(groups).orderBy(groups.name);

    if (allGroups.length === 0) return [];

    const groupIds = allGroups.map((g) => g.id);
    const perms = await db
      .select()
      .from(groupPermissions)
      .where(inArray(groupPermissions.groupId, groupIds));

    return allGroups.map((g) => ({
      ...g,
      permissions: perms
        .filter((p) => p.groupId === g.id)
        .map((p) => p.permission),
    }));
  },

  async findById(id: string): Promise<GroupWithPermissions | null> {
    const result = await db
      .select()
      .from(groups)
      .where(eq(groups.id, id))
      .limit(1);

    if (!result[0]) return null;

    const perms = await db
      .select()
      .from(groupPermissions)
      .where(eq(groupPermissions.groupId, id));

    return {
      ...result[0],
      permissions: perms.map((p) => p.permission),
    };
  },

  async create(data: {
    name: string;
    description?: string;
    icon?: string;
    permissions: string[];
  }): Promise<Group> {
    const [group] = await db
      .insert(groups)
      .values({ name: data.name, description: data.description, icon: data.icon || "Shield" })
      .returning();

    if (data.permissions.length > 0) {
      await db.insert(groupPermissions).values(
        data.permissions.map((p) => ({ groupId: group.id, permission: p }))
      );
    }

    return group;
  },

  async update(
    id: string,
    data: { name: string; description?: string; icon?: string; permissions: string[] }
  ): Promise<Group> {
    const [group] = await db
      .update(groups)
      .set({
        name: data.name,
        description: data.description,
        icon: data.icon || "Shield",
        updatedAt: new Date().toISOString(),
      })
      .where(eq(groups.id, id))
      .returning();

    // Substitui todas as permissões
    await db
      .delete(groupPermissions)
      .where(eq(groupPermissions.groupId, id));

    if (data.permissions.length > 0) {
      await db.insert(groupPermissions).values(
        data.permissions.map((p) => ({ groupId: id, permission: p }))
      );
    }

    return group;
  },

  async delete(id: string): Promise<void> {
    await db.delete(groups).where(eq(groups.id, id));
  },

  /** Retorna todas as chaves de permissão dos grupos de um usuário */
  async getUserPermissions(userId: string): Promise<string[]> {
    const result = await db
      .select({ permission: groupPermissions.permission })
      .from(userGroups)
      .innerJoin(
        groupPermissions,
        eq(userGroups.groupId, groupPermissions.groupId)
      )
      .where(eq(userGroups.userId, userId));

    return [...new Set(result.map((r) => r.permission))];
  },

  /** Retorna os IDs dos grupos de um usuário */
  async getUserGroupIds(userId: string): Promise<string[]> {
    const result = await db
      .select({ groupId: userGroups.groupId })
      .from(userGroups)
      .where(eq(userGroups.userId, userId));
    return result.map((r) => r.groupId);
  },

  /** Substitui os grupos de um usuário */
  async setUserGroups(userId: string, groupIds: string[]): Promise<void> {
    await db.delete(userGroups).where(eq(userGroups.userId, userId));
    if (groupIds.length > 0) {
      await db
        .insert(userGroups)
        .values(groupIds.map((groupId) => ({ userId, groupId })));
    }
  },
};

