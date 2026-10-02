"use server";

import { db } from "@/lib/db";
import { autoReplies, systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth/guards"; // Use only if this is admin restricted

export async function createAutoReplyAction(formData: FormData) {
  // Opcional: restringir apenas a quem gerencia
  // await requirePermission("GRUPOS_GERENCIAR"); // Como não tem permissão específica para WA, pode-se usar uma genérica ou admin.
  
  const keyword = (formData.get("keyword") as string)?.trim();
  const response = (formData.get("response") as string)?.trim();

  if (!keyword || !response) return;

  await db.insert(autoReplies).values({
    keyword,
    response,
    active: true,
  });

  revalidatePath("/dashboard/settings/whatsapp");
}

export async function deleteAutoReplyAction(id: string) {
  await db.delete(autoReplies).where(eq(autoReplies.id, id));
  revalidatePath("/dashboard/settings/whatsapp");
}

export async function toggleAutoReplyAction(id: string, currentState: boolean) {
  await db.update(autoReplies).set({ active: !currentState }).where(eq(autoReplies.id, id));
  revalidatePath("/dashboard/settings/whatsapp");
}

export async function toggleBotModeAction(enabled: boolean) {
  const existing = await db.select().from(systemSettings).where(eq(systemSettings.key, "auto_reply_mode")).limit(1);
  if (existing.length === 0) {
    await db.insert(systemSettings).values({ key: "auto_reply_mode", value: enabled.toString() });
  } else {
    await db.update(systemSettings).set({ value: enabled.toString(), updatedAt: new Date().toISOString() }).where(eq(systemSettings.key, "auto_reply_mode"));
  }
  revalidatePath("/dashboard");
}

export async function sendChatMessageAction(chatId: string, formData: FormData) {
  const body = formData.get("body") as string;
  if (!body?.trim()) return;

  const { outboundMessages } = await import("@/lib/db/schema");
  await db.insert(outboundMessages).values({
    chatId,
    body: body.trim(),
  });

  revalidatePath(`/dashboard/chats/${encodeURIComponent(chatId)}`);
}
