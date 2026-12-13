import { NextResponse } from "next/server";
import { inngest, inngestConfigured } from "@/lib/inngest";
import { fetchPendingPledges, getFeature, logActivity, shipFeatureInline } from "@/lib/pledges";

/**
 * POST /api/ship { featureId } — PM clicks "Ship Feature".
 * Primary path: emit `feature/shipped` to Inngest (durable batch charging).
 * Fallback: if Inngest isn't reachable, run the same workflow in-process so the demo never stalls.
 */
export async function POST(req: Request) {
  try {
    const { featureId } = await req.json();
    if (!featureId) return NextResponse.json({ error: "featureId is required" }, { status: 400 });
    const feature = await getFeature(featureId);
    if (!feature) return NextResponse.json({ error: "Unknown feature" }, { status: 404 });
    // Re-running ship is allowed only to retry pledges a previous run didn't charge (e.g. a network blip).
    if (feature.status === "shipped" && (await fetchPendingPledges(featureId)).length === 0)
      return NextResponse.json({ error: "Already shipped — every pledge has been processed" }, { status: 409 });
    // Trust rule: a pledge window that has closed can never be charged.
    if (new Date(feature.expires_at).getTime() < Date.now())
      return NextResponse.json({ error: "30-day window passed — pledges expired, nothing will be charged" }, { status: 409 });

    if (inngestConfigured) {
      try {
        const { ids } = await inngest.send({ name: "feature/shipped", data: { featureId } });
        await logActivity("info", `Inngest event feature/shipped queued (${ids[0]?.slice(0, 10) ?? "ok"}…)`, featureId);
        return NextResponse.json({ ok: true, mode: "inngest", eventIds: ids });
      } catch (e) {
        console.warn("Inngest unreachable, running ship workflow inline:", (e as Error).message);
      }
    }
    const results = await shipFeatureInline(featureId);
    return NextResponse.json({ ok: true, mode: "inline", results });
  } catch (e) {
    console.error("/api/ship", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** GET /api/ship — reports which ship path will be used (no secrets). */
export async function GET() {
  return NextResponse.json({
    mode: inngestConfigured ? "inngest" : "inline",
    inngestEventKey: Boolean(process.env.INNGEST_EVENT_KEY),
    inngestSigningKey: Boolean(process.env.INNGEST_SIGNING_KEY),
    inngestDev: Boolean(process.env.INNGEST_DEV),
    webhooks: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
  });
}
