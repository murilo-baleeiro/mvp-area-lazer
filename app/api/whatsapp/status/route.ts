import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const result = await db.select().from(systemSettings).where(eq(systemSettings.key, "wa_state")).limit(1);
  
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
