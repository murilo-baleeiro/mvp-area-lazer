"use server";

import { db } from "@/lib/db";
import { autoReplies, systemSettings } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin, requirePermission } from "@/lib/auth/guards";

// ─── Respostas automáticas ─────────────────────────────────────────────────────
// Somente ADMIN pode criar/editar/excluir regras de automação do WhatsApp.

export async function createAutoReplyAction(formData: FormData) {
  await requireAdmin();

  const isGreeting = formData.get("isGreeting") === "true";
  const keyword = (formData.get("keyword") as string)?.trim() || (isGreeting ? "*" : "");
  const response = (formData.get("response") as string)?.trim();
  const delayStr = formData.get("delay") as string;
  const delay = delayStr ? parseInt(delayStr, 10) : 5;

  if (!response || (!isGreeting && !keyword)) return;

  await db.insert(autoReplies).values({
    keyword,
    response,
    delay: isNaN(delay) || delay < 0 ? 5 : delay,
    isGreeting,
    active: true,
  });

  revalidatePath("/dashboard/settings/bot");
}

export async function deleteAutoReplyAction(id: string) {
  await requireAdmin();

  await db
    .update(autoReplies)
    .set({ deletedAt: sql`(datetime('now'))` })
    .where(eq(autoReplies.id, id));

  revalidatePath("/dashboard/settings/bot");
}

export async function toggleAutoReplyAction(id: string, currentState: boolean) {
  await requireAdmin();

  await db
    .update(autoReplies)
    .set({ active: !currentState })
    .where(eq(autoReplies.id, id));

  revalidatePath("/dashboard/settings/bot");
}

// ─── Bot mode ──────────────────────────────────────────────────────────────────
// Somente ADMIN pode ligar/desligar o modo automático.

export async function toggleBotModeAction(enabled: boolean) {
  await requireAdmin();

  const existing = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, "auto_reply_mode"))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(systemSettings).values({ key: "auto_reply_mode", value: enabled.toString() });
  } else {
    await db
      .update(systemSettings)
      .set({ value: enabled.toString(), updatedAt: new Date().toISOString() })
      .where(eq(systemSettings.key, "auto_reply_mode"));
  }

  revalidatePath("/dashboard");
}

// ─── Enviar mensagem no chat ────────────────────────────────────────────────────
// Requer permissão de gerenciar atendimentos.

export async function sendChatMessageAction(chatId: string, formData: FormData) {
  await requirePermission("ATENDIMENTOS_GERENCIAR");
  const { getSession } = await import("@/lib/auth/session");
  const session = await getSession();
  const operatorName = session?.name || "Operador";

  const body = formData.get("body") as string;
  if (!body?.trim()) return;

  const finalBody = `*${operatorName}:*\n${body.trim()}`;

  const { outboundMessages } = await import("@/lib/db/schema");
  await db.insert(outboundMessages).values({
    chatId,
    body: finalBody,
  });

  revalidatePath(`/dashboard/chats/${encodeURIComponent(chatId)}`);
}

// ─── Desconectar WhatsApp ──────────────────────────────────────────────────────
// Somente ADMIN pode desconectar o WhatsApp.

export async function disconnectWhatsAppAction() {
  await requireAdmin();

  const existing = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, "wa_state"))
    .limit(1);

  if (existing.length > 0 && existing[0].value) {
    const currentState = JSON.parse(existing[0].value);
    currentState.command = "logout";
    currentState.isConnected = false;
    currentState.qrCodeUrl = null;
    currentState.isInitializing = true;

    await db
      .update(systemSettings)
      .set({ value: JSON.stringify(currentState), updatedAt: new Date().toISOString() })
      .where(eq(systemSettings.key, "wa_state"));
  }

  revalidatePath("/dashboard");
}
