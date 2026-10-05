import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { places } from "@/lib/db/schema";
import { like, isNull, and } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";

  let query = db.select({
    id: places.id,
    name: places.name,
    address: places.address,
    maxCapacity: places.maxCapacity,
    price: places.price,
    priceType: places.priceType,
    active: places.active
  }).from(places).where(isNull(places.deletedAt));

  if (q.trim()) {
    query = db.select({
      id: places.id,
      name: places.name,
      address: places.address,
      maxCapacity: places.maxCapacity,
      price: places.price,
      priceType: places.priceType,
      active: places.active
    }).from(places).where(and(isNull(places.deletedAt), like(places.name, `%${q}%`)));
  }

  const all = searchParams.get("all") === "true";
  const results = all ? await query : await query.limit(10);
  return NextResponse.json({ places: results });
}

export const dynamic = "force-dynamic";
