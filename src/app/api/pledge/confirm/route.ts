import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { recordPledgeFromSession } from "@/lib/pledges";
import { inngest, inngestConfigured } from "@/lib/inngest";


/**
 * POST /api/pledge/confirm { sessionId }
 * Called by the feed right after the Checkout redirect. Verifies the session with
 * Stripe server-side and records the pledge (idempotent with the webhook), so the
 * UI flips to "Pledged" instantly even if the webhook is delayed or not wired up.
 */
export async function POST(req: Request) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== "string" || !sessionId.startsWith("cs_"))
      return NextResponse.json({ error: "sessionId required" }, { status: 400 });
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const result = await recordPledgeFromSession(session, "redirect");
    if (!result) return NextResponse.json({ error: "Session not complete" }, { status: 409 });
    if (result.created && inngestConfigured) {
      await inngest
        .send({ name: "pledge/created", data: { pledgeId: result.pledge.id, featureId: result.pledge.feature_id } })
        .catch((e) => console.warn("inngest pledge/created not sent:", e.message));
    }
    return NextResponse.json({ pledge: result.pledge, created: result.created });
  } catch (e) {
    console.error("/api/pledge/confirm", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
