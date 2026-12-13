import { NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { getFeature, logActivity } from "@/lib/pledges";
import { DEMO_USER_ID, formatUsd } from "@/lib/types";


// In dev, trust the actual origin (port 3000 may be taken); in prod use the configured public URL.
function appUrl(req: Request) {
  if (process.env.NODE_ENV === "development" || !process.env.NEXT_PUBLIC_APP_URL) return new URL(req.url).origin;
  return process.env.NEXT_PUBLIC_APP_URL;
}

/** POST /api/pledge — creates a Customer + Checkout Session in SETUP mode ($0.00 today). */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const featureId: string | undefined = body.featureId;
    const demoUserId: string = body.demoUserId || DEMO_USER_ID;
    if (!featureId) return NextResponse.json({ error: "featureId is required" }, { status: 400 });

    const feature = await getFeature(featureId);
    if (!feature) return NextResponse.json({ error: "Unknown feature" }, { status: 404 });
    if (feature.status !== "open") return NextResponse.json({ error: "Feature already shipped" }, { status: 409 });
    if (new Date(feature.expires_at).getTime() < Date.now())
      return NextResponse.json({ error: "Pledge window closed" }, { status: 409 });

    const customer = await stripe.customers.create({
      name: "Arush Kumar Singh (demo)",
      metadata: { demoUserId },
    });

    const base = appUrl(req);
    const deadline = new Date(feature.expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const session = await stripe.checkout.sessions.create({
      mode: "setup",
      currency: "usd",
      customer: customer.id,
      allowed_payment_method_types: ["card"], // (renamed from payment_method_types in stripe-node v23)
      metadata: { featureId, demoUserId },
      // Stripe India accounts require the buyer's name + address on export (cross-border) charges,
      // so collect it here and copy it onto the Customer for the later off-session PaymentIntent.
      billing_address_collection: "required",
      customer_update: { address: "auto", name: "auto" },
      setup_intent_data: {
        metadata: { featureId, demoUserId },
        description: `Pre-order: ${feature.title}`,
      },
      custom_text: {
        submit: {
          message: `$0.00 today. You'll be charged ${formatUsd(feature.pledge_price_cents)} only if "${feature.title}" ships by ${deadline}. Otherwise the pledge expires and your card is removed.`,
        },
      },
      success_url: `${base}/?pledge_success=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/?pledge_canceled=1`,
    });

    await logActivity("info", `Checkout Session (setup mode) opened for "${feature.title}" — customer ${customer.id}`, featureId);
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("/api/pledge", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
