import { NextResponse } from "next/server";
import { getSavedCard } from "@/lib/pledges";
import { DEMO_USER_ID } from "@/lib/types";

/** GET /api/card — the demo user's saved card (brand + last4 only), or null. */
export async function GET() {
  const card = await getSavedCard(DEMO_USER_ID);
  return NextResponse.json({ card: card ? { brand: card.brand, last4: card.last4 } : null }, { headers: { "cache-control": "no-store" } });
}
