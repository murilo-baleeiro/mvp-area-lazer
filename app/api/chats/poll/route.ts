import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { chats } from "@/lib/db/schema";
import { desc, isNull, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const latestChat = await db
    .select({ lastMessageAt: chats.lastMessageAt })
    .from(chats)
    .where(isNull(chats.deletedAt))
    .orderBy(desc(chats.lastMessageAt))
    .limit(1);

  const globalUpdateAt = latestChat.length > 0 ? latestChat[0].lastMessageAt : "";

  const unreadResult = await db.select({ total: sql<number>`SUM(${chats.unreadCount})` }).from(chats).where(isNull(chats.deletedAt));
  const totalUnread = unreadResult[0]?.total || 0;

  return NextResponse.json({ globalUpdateAt, totalUnread });
}

export const dynamic = "force-dynamic";
