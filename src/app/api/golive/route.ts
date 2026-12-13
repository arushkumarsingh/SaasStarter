import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getFeature, logActivity } from "@/lib/pledges";
import { POST as ship } from "../ship/route";

/** POST /api/golive { featureId } — PM clicks "Go Live" after the agent's PR is merged: v2 appears in the feed and pledgers are charged. */
export async function POST(req: Request) {
  try {
    const { featureId } = await req.json();
    const f = featureId ? await getFeature(featureId) : null;
    if (!f) return NextResponse.json({ error: "Unknown feature" }, { status: 404 });
    if (f.build_status !== "merged") return NextResponse.json({ error: "The agent's PR isn't merged yet" }, { status: 409 });
    const { data } = await supabaseAdmin.from("features").update({ build_status: "live" }).eq("id", featureId).eq("build_status", "merged").select("id");
    if (!data?.length) return NextResponse.json({ error: "Already live" }, { status: 409 });
    await logActivity("ship", `🟢 PM went live with "${f.title}" (PR #${f.pr_number}): v2 is now visible in the app`, featureId);
    // Same path as "Ship & charge": pledgers are charged off-session and unlocked.
    return await ship(new Request(req.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ featureId }) }));
  } catch (e) {
    console.error("/api/golive", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
