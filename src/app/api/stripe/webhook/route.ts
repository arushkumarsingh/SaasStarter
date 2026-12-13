import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { inngest, inngestConfigured } from "@/lib/inngest";
import { logActivity, markPledgeCharged, markPledgeFailed, recordPledgeFromSession } from "@/lib/pledges";


/** POST /api/stripe/webhook — signature-verified Stripe events drive pledge state. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  const payload = await req.text();
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (e) {
    console.error("Webhook signature verification failed", (e as Error).message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode !== "setup") break; // payment-link recoveries are handled via payment_intent.succeeded
        const result = await recordPledgeFromSession(session, "webhook");
        if (result?.created && inngestConfigured) {
          await inngest
            .send({ name: "pledge/created", data: { pledgeId: result.pledge.id, featureId: result.pledge.feature_id } })
            .catch((e) => console.warn("inngest pledge/created not sent:", e.message));
        }
        break;
      }
      case "payment_intent.succeeded": {
        const pi = event.data.object;
        const changed = await markPledgeCharged(pi, "webhook");
        if (changed && pi.metadata?.recovery === "true")
          await logActivity("charge", `💳 Recovery Payment Link paid — pledge ${pi.metadata.pledgeId.slice(0, 8)} recovered`, pi.metadata.featureId);
        break;
      }
      case "payment_intent.payment_failed": {
        const pi = event.data.object;
        const pledgeId = pi.metadata?.pledgeId;
        if (pledgeId && pi.metadata?.recovery !== "true")
          await markPledgeFailed(pledgeId, pi.id, pi.last_payment_error?.message ?? "Payment failed", "webhook");
        break;
      }
    }
    return NextResponse.json({ received: true });
  } catch (e) {
    console.error(`Webhook ${event.type} handler failed`, e);
    // 500 → Stripe retries the event; all handlers are idempotent.
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
