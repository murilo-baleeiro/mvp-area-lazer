import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

export async function GET() {
  // ── Autenticação ───────────────────────────────────────────────────────────
  // O status do WhatsApp (QR code, estado de conexão) é informação sensível
  // que não deve ser exposta publicamente.
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  // ── Autorização: somente ADMIN ─────────────────────────────────────────────
  if (session.role !== "ADMIN") {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }

  const result = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, "wa_state"))
    .limit(1);

  if (result.length > 0 && result[0].value) {
    const state = JSON.parse(result[0].value);
    return NextResponse.json(state);
  }

  return NextResponse.json({
    isConnected: false,
    isInitializing: true,
    qrCodeUrl: null,
  });
}

export const dynamic = "force-dynamic";
