import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { expirePledge, logActivity } from "@/lib/pledges";

/**
 * POST /api/demo/expire { featureId } — fast-forwards the 30-day trust rule for the stage:
 * runs the exact same expiry the Inngest sleeper runs on day 30.
 */
export async function POST(req: Request) {
  try {
    const { featureId } = await req.json();
    const { data } = await supabaseAdmin.from("pledges").select("id").eq("feature_id", featureId).eq("status", "pledged");
    await logActivity("info", `⏩ Fast-forwarding 30 days for "${featureId}"…`, featureId);
    let expired = 0;
    for (const p of data ?? []) if (await expirePledge(p.id, { force: true })) expired++;
    if (!expired) await logActivity("info", "No open pledges to expire.", featureId);
    return NextResponse.json({ ok: true, expired });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
