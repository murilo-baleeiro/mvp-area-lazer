import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { chatMessages, outboundMessages } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // ── Autenticação ───────────────────────────────────────────────────────────
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  const msgs = await db
    .select({ id: chatMessages.id })
    .from(chatMessages)
    .where(eq(chatMessages.chatId, decodedId));

  const outs = await db
    .select({ id: outboundMessages.id })
    .from(outboundMessages)
    .where(eq(outboundMessages.chatId, decodedId));

  return NextResponse.json({ totalCount: msgs.length + outs.length, outboundCount: outs.length });
}

export const dynamic = "force-dynamic";
