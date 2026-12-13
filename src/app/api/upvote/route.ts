import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

/** POST /api/upvote { featureId, delta: 1 | -1 } — free upvote (the "what users say" signal). */
export async function POST(req: Request) {
  const { featureId, delta } = await req.json().catch(() => ({}));
  if (!featureId || (delta !== 1 && delta !== -1)) return NextResponse.json({ error: "featureId and delta (±1) required" }, { status: 400 });
  const { error } = await supabaseAdmin.rpc("adjust_upvotes", { p_feature_id: featureId, p_delta: delta });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
