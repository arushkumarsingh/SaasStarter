import "server-only";
import type Stripe from "stripe";
import { stripe, webhooksEnabled } from "./stripe";
import { supabaseAdmin } from "./supabase-admin";
import { SEED_FEATURES, SEED_TOTAL_CENTS } from "./seed";
import { DEMO_USER_ID, formatMoney, formatUsd, type Feature, type Pledge } from "./types";
import { getLocale } from "./i18n";
import { maybeStartAutoBuild, runAutoBuildInline } from "./autobuild";
import { after } from "next/server";
import { inngest, inngestConfigured } from "./inngest";

/**
 * All pledge state transitions live here so the Stripe webhook, the redirect
 * confirmation, the Inngest workflow and the inline fallback share one
 * idempotent implementation. Every transition is a conditional UPDATE, so a
 * webhook and an inline call racing each other can never double-count.
 */

export async function logActivity(kind: string, message: string, featureId?: string | null) {
  const { error } = await supabaseAdmin
    .from("activity_log")
    .insert({ kind, message, feature_id: featureId ?? null });
  if (error) console.error("activity_log insert failed", error.message);
}

export async function getFeature(featureId: string): Promise<Feature | null> {
  const { data } = await supabaseAdmin.from("features").select("*").eq("id", featureId).maybeSingle();
  return (data as Feature | null) ?? null;
}

const short = (id?: string | null) => (id ? `${id.slice(0, 14)}…` : "—");

/* ------------------------------------------------------------------ */
/* 1. Card saved via Checkout (Setup Mode)                             */
/* ------------------------------------------------------------------ */

export type RecordResult = { pledge: Pledge; created: boolean };

/** Records a pledge from a completed setup-mode Checkout Session. Idempotent on session id. */
export async function recordPledgeFromSession(
  session: Stripe.Checkout.Session,
  source: "webhook" | "redirect",
): Promise<RecordResult | null> {
  if (session.mode !== "setup" || session.status !== "complete") return null;
  const featureId = session.metadata?.featureId;
  const demoUserId = session.metadata?.demoUserId || DEMO_USER_ID;
  if (!featureId) return null;

  const existing = await supabaseAdmin
    .from("pledges")
    .select("*")
    .eq("stripe_checkout_session_id", session.id)
    .maybeSingle();
  if (existing.data) return { pledge: existing.data as Pledge, created: false };

  const setupIntentId = typeof session.setup_intent === "string" ? session.setup_intent : session.setup_intent?.id;
  if (!setupIntentId) throw new Error(`Session ${session.id} has no setup_intent`);
  const setupIntent = await stripe.setupIntents.retrieve(setupIntentId);
  const paymentMethodId =
    typeof setupIntent.payment_method === "string" ? setupIntent.payment_method : setupIntent.payment_method?.id;
  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!customerId || !paymentMethodId) throw new Error(`Session ${session.id} missing customer or payment method`);

  const feature = await getFeature(featureId);
  const amount = feature?.pledge_price_cents ?? 500; // USD-equivalent for the PM's revenue totals
  // Currency/amount were set server-side from the locale table when the Checkout Session was created.
  const loc = getLocale(session.metadata?.locale);
  const currency = session.currency ?? loc.currency;
  const chargeAmount = Number(session.metadata?.chargeAmount) || loc.price;

  const inserted = await supabaseAdmin
    .from("pledges")
    .insert({
      feature_id: featureId,
      demo_user_id: demoUserId,
      stripe_customer_id: customerId,
      stripe_checkout_session_id: session.id,
      stripe_setup_intent_id: setupIntentId,
      stripe_payment_method_id: paymentMethodId,
      amount_cents: amount,
      currency,
      charge_amount: chargeAmount,
      locale: loc.code,
      status: "pledged",
    })
    .select("*")
    .single();

  if (inserted.error) {
    // Unique violation => the other path (webhook vs redirect) won the race. Not an error.
    if (inserted.error.code === "23505") {
      const again = await supabaseAdmin.from("pledges").select("*").eq("stripe_checkout_session_id", session.id).single();
      return { pledge: again.data as Pledge, created: false };
    }
    throw new Error(inserted.error.message);
  }

  await supabaseAdmin.rpc("increment_committed", { p_feature_id: featureId, p_amount: amount });
  await triggerAutoBuildIfReady(featureId);

  let cardLabel = "card";
  try {
    const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
    if (pm.card) {
      cardLabel = `${pm.card.brand} •••• ${pm.card.last4}`;
      // Remember the card so the next pledge is one click (no second Checkout).
      await supabaseAdmin.from("saved_cards").upsert({
        demo_user_id: demoUserId, stripe_customer_id: customerId, stripe_payment_method_id: paymentMethodId,
        brand: pm.card.brand, last4: pm.card.last4, updated_at: new Date().toISOString(),
      });
    }
  } catch {}

  await logActivity(
    "setup",
    `SetupIntent ${short(setupIntentId)} saved ${cardLabel} (${paymentMethodId.slice(0, 12)}…) — $0.00 charged today`,
    featureId,
  );
  await logActivity(
    "pledge",
    `${demoUserId} pledged ${formatMoney(chargeAmount, currency)} (${loc.country}) to "${feature?.title ?? featureId}" via ${source === "webhook" ? "checkout.session.completed webhook" : "Checkout redirect"}`,
    featureId,
  );

  return { pledge: inserted.data as Pledge, created: true };
}

/* ------------------------------------------------------------------ */
/* 2. Ship → off-session charge                                        */
/* ------------------------------------------------------------------ */

export async function markFeatureShipped(featureId: string) {
  const { data } = await supabaseAdmin
    .from("features")
    .update({ status: "shipped" })
    .eq("id", featureId)
    .eq("status", "open")
    .select("*");
  const feature = await getFeature(featureId);
  if (data?.length) await logActivity("ship", `🚀 PM shipped "${feature?.title ?? featureId}" — charging pledgers off-session`, featureId);
  return feature;
}

export async function fetchPendingPledges(featureId: string): Promise<Pledge[]> {
  const { data, error } = await supabaseAdmin
    .from("pledges")
    .select("*")
    .eq("feature_id", featureId)
    .eq("status", "pledged");
  if (error) throw new Error(error.message);
  return (data ?? []) as Pledge[];
}

export type ChargeOutcome =
  | { status: "succeeded"; paymentIntentId: string }
  | { status: "processing"; paymentIntentId: string }
  | { status: "failed"; paymentIntentId: string | null; reason: string };

/** Fires the off-session PaymentIntent for one pledge. Safe to retry (Stripe idempotency key). */
export async function chargePledge(pledge: Pledge, recordInline: boolean): Promise<ChargeOutcome> {
  try {
    const pi = await stripe.paymentIntents.create(
      {
        amount: pledge.charge_amount ?? pledge.amount_cents,
        currency: pledge.currency || "usd", // cross-border: charged in the buyer's own currency
        customer: pledge.stripe_customer_id,
        payment_method: pledge.stripe_payment_method_id!,
        off_session: true,
        confirm: true,
        description: `SaasStarter: ${pledge.feature_id} shipped`,
        metadata: { pledgeId: pledge.id, featureId: pledge.feature_id, feature_id: pledge.feature_id, demoUserId: pledge.demo_user_id },
      },
      { idempotencyKey: `saasstarter-charge-${pledge.id}` },
    );
    await supabaseAdmin.from("pledges").update({ stripe_payment_intent_id: pi.id }).eq("id", pledge.id);
    await logActivity("info", `Off-session PaymentIntent ${short(pi.id)} created (${formatMoney(pi.amount, pi.currency)}) — status: ${pi.status}`, pledge.feature_id);
    if (pi.status === "succeeded") {
      if (recordInline) await markPledgeCharged(pi, "inline");
      return { status: "succeeded", paymentIntentId: pi.id };
    }
    return { status: "processing", paymentIntentId: pi.id };
  } catch (err) {
    const e = err as Stripe.errors.StripeError & { raw?: { payment_intent?: Stripe.PaymentIntent } };
    const pi = e.raw?.payment_intent ?? (e as unknown as { payment_intent?: Stripe.PaymentIntent }).payment_intent;
    const reason = e.message || "Card declined";
    if (e.type === "StripeCardError" || pi) {
      // Failures are always recorded right away (idempotent with the payment_failed webhook).
      await markPledgeFailed(pledge.id, pi?.id ?? null, reason, "inline");
      return { status: "failed", paymentIntentId: pi?.id ?? null, reason };
    }
    throw err; // network / config errors: let Inngest retry the step
  }
}

/** payment_intent.succeeded → unlock. Only transitions pledged/failed → charged once. */
export async function markPledgeCharged(pi: Stripe.PaymentIntent, source: "webhook" | "inline") {
  const pledgeId = pi.metadata?.pledgeId;
  if (!pledgeId) return false;
  const { data } = await supabaseAdmin
    .from("pledges")
    .update({ status: "charged", stripe_payment_intent_id: pi.id })
    .eq("id", pledgeId)
    .in("status", ["pledged", "failed"])
    .select("*");
  if (!data?.length) return false;
  const pledge = data[0] as Pledge;
  await logActivity(
    "charge",
    `✅ ${source === "webhook" ? "Webhook payment_intent.succeeded" : "PaymentIntent succeeded"} ${short(pi.id)} (${formatMoney(pi.amount, pi.currency)}) → unlocked "${pledge.feature_id}" for ${pledge.demo_user_id}`,
    pledge.feature_id,
  );
  return true;
}

/** payment_intent.payment_failed → keep locked and generate a Payment Link to recover. */
export async function markPledgeFailed(
  pledgeId: string,
  paymentIntentId: string | null,
  reason: string,
  source: "webhook" | "inline",
) {
  const { data } = await supabaseAdmin
    .from("pledges")
    .update({ status: "failed", stripe_payment_intent_id: paymentIntentId })
    .eq("id", pledgeId)
    .eq("status", "pledged")
    .select("*");
  if (!data?.length) return null;
  const pledge = data[0] as Pledge;
  const feature = await getFeature(pledge.feature_id);

  let recoveryUrl: string | null = null;
  try {
    const price = await stripe.prices.create({
      currency: pledge.currency || "usd",
      unit_amount: pledge.charge_amount ?? pledge.amount_cents,
      product_data: { name: `Unlock: ${feature?.title ?? pledge.feature_id}` },
    });
    const link = await stripe.paymentLinks.create({
      line_items: [{ price: price.id, quantity: 1 }],
      billing_address_collection: "required", // Stripe India: export charges need name + address
      metadata: { pledgeId: pledge.id, featureId: pledge.feature_id },
      // The recovered payment fires payment_intent.succeeded with these metadata → same unlock path.
      payment_intent_data: { metadata: { pledgeId: pledge.id, featureId: pledge.feature_id, feature_id: pledge.feature_id, recovery: "true" } },
      after_completion: {
        type: "redirect",
        redirect: { url: `${process.env.NEXT_PUBLIC_APP_URL}/app?recovered=1` },
      },
    });
    recoveryUrl = link.url;
    await supabaseAdmin.from("pledges").update({ recovery_url: recoveryUrl }).eq("id", pledge.id);
  } catch (e) {
    console.error("payment link creation failed", e);
  }

  await logActivity(
    "failed",
    `⚠️ ${source === "webhook" ? "Webhook payment_intent.payment_failed" : "Off-session charge failed"} ${short(paymentIntentId)}: ${reason}${recoveryUrl ? ` — recovery Payment Link: ${recoveryUrl}` : ""}`,
    pledge.feature_id,
  );
  return recoveryUrl;
}

/**
 * Safety net: the payment_intent.succeeded webhook normally unlocks within ~1s. If it
 * hasn't arrived (webhook misconfigured / forwarding down), re-read the PaymentIntent
 * from Stripe and unlock from the server. No-op if the webhook already did it.
 */
export async function ensureChargeRecorded(paymentIntentId: string) {
  const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (pi.status !== "succeeded") return false;
  return markPledgeCharged(pi, "inline");
}

/** Runs the whole ship workflow in-process (used when Inngest is not reachable). */
export async function shipFeatureInline(featureId: string) {
  await markFeatureShipped(featureId);
  const pledges = await fetchPendingPledges(featureId);
  const recordInline = !webhooksEnabled();
  const results = [];
  for (const p of pledges) results.push(await chargePledge(p, recordInline));
  if (!pledges.length) await logActivity("info", `No pending pledges to charge for "${featureId}"`, featureId);
  const succeeded = results.filter((r) => r.status === "succeeded");
  if (!recordInline && succeeded.length) {
    await new Promise((r) => setTimeout(r, 4000));
    for (const r of succeeded) await ensureChargeRecorded(r.paymentIntentId!);
  }
  return results;
}

/* ------------------------------------------------------------------ */
/* 3. 30-day trust rule                                                */
/* ------------------------------------------------------------------ */

/**
 * Hard trust rule: if the feature didn't ship before its deadline the pledge
 * dies, the committed revenue is released, and the saved card is DETACHED
 * from the customer in Stripe, so it cannot be charged later even by mistake.
 */
export async function expirePledge(pledgeId: string, opts: { force?: boolean } = {}) {
  const { data: pledge } = await supabaseAdmin.from("pledges").select("*").eq("id", pledgeId).maybeSingle();
  if (!pledge || pledge.status !== "pledged") return false;
  const feature = await getFeature(pledge.feature_id);
  if (!feature || feature.status !== "open") return false;
  if (!opts.force && new Date(feature.expires_at).getTime() > Date.now()) return false;

  const { data } = await supabaseAdmin
    .from("pledges")
    .update({ status: "expired" })
    .eq("id", pledgeId)
    .eq("status", "pledged")
    .select("id");
  if (!data?.length) return false;

  await supabaseAdmin.rpc("increment_committed", { p_feature_id: pledge.feature_id, p_amount: -pledge.amount_cents });
  if (pledge.stripe_payment_method_id) {
    await supabaseAdmin.from("saved_cards").delete().eq("stripe_payment_method_id", pledge.stripe_payment_method_id);
    try {
      await stripe.paymentMethods.detach(pledge.stripe_payment_method_id);
    } catch (e) {
      console.error("detach failed", e);
    }
  }
  await logActivity(
    "expired",
    `⏱ 30-day rule: "${feature.title}" didn't ship — pledge expired, ${formatUsd(pledge.amount_cents)} released, card ${String(pledge.stripe_payment_method_id).slice(0, 12)}… detached. Never charged.`,
    pledge.feature_id,
  );
  return true;
}

/* ------------------------------------------------------------------ */
/* 4. Demo reset                                                       */
/* ------------------------------------------------------------------ */

export async function resetDemo() {
  const del = await supabaseAdmin.from("pledges").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (del.error) throw new Error(del.error.message);
  const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  const up = await supabaseAdmin
    .from("features")
    .upsert(
      SEED_FEATURES.map((f) => ({
        ...f, status: "open", expires_at: expires,
        threshold_cents: "threshold_cents" in f ? f.threshold_cents : null,
        build_status: "idle", sandbox_id: null, pr_number: null, pr_url: null, pr_title: null,
      })),
    );
  if (up.error) throw new Error(up.error.message);
  await supabaseAdmin.from("activity_log").delete().gt("id", 0);
  await logActivity("reset", `Demo reset — AI-Slop Filter re-locked, roadmap restored to ${formatUsd(SEED_TOTAL_CENTS)} committed.`);
}

/** Threshold check after every pledge: the one caller that claims the build kicks off the agent pipeline. */
async function triggerAutoBuildIfReady(featureId: string) {
  try {
    if (!(await maybeStartAutoBuild(featureId))) return;
    if (inngestConfigured) {
      try {
        await inngest.send({ name: "feature/threshold-hit", data: { featureId } });
        return;
      } catch (e) {
        console.warn("Inngest unreachable, running autobuild inline:", (e as Error).message);
      }
    }
    after(() => runAutoBuildInline(featureId));
  } catch (e) {
    console.error("autobuild trigger failed", e);
  }
}

/* ------------------------------------------------------------------ */
/* One-click pledge with the card saved by the first Checkout          */
/* ------------------------------------------------------------------ */

export type SavedCard = { brand: string | null; last4: string | null };

/** The demo user's saved card, verified against Stripe (a detached/expired card is forgotten). */
export async function getSavedCard(demoUserId: string): Promise<(SavedCard & { customerId: string; paymentMethodId: string }) | null> {
  const { data } = await supabaseAdmin.from("saved_cards").select("*").eq("demo_user_id", demoUserId).maybeSingle();
  if (!data) return null;
  try {
    const pm = await stripe.paymentMethods.retrieve(data.stripe_payment_method_id);
    if (pm.customer !== data.stripe_customer_id) throw new Error("detached");
  } catch {
    await supabaseAdmin.from("saved_cards").delete().eq("demo_user_id", demoUserId);
    return null;
  }
  return { brand: data.brand, last4: data.last4, customerId: data.stripe_customer_id, paymentMethodId: data.stripe_payment_method_id };
}

/** Creates a pledge straight from the saved card: no Checkout, still $0 today. */
export async function pledgeWithSavedCard(featureId: string, demoUserId: string, localeCode?: string): Promise<Pledge> {
  const card = await getSavedCard(demoUserId);
  if (!card) throw new Error("No saved card");
  const feature = await getFeature(featureId);
  if (!feature) throw new Error("Unknown feature");
  if (feature.status !== "open") throw new Error("Feature already shipped");
  if (new Date(feature.expires_at).getTime() < Date.now()) throw new Error("Pledge window closed");
  const dup = await supabaseAdmin.from("pledges").select("id").eq("feature_id", featureId).eq("demo_user_id", demoUserId).in("status", ["pledged", "charged", "failed"]).limit(1);
  if (dup.data?.length) throw new Error("You already pledged to this feature");

  const loc = getLocale(localeCode);
  const inserted = await supabaseAdmin
    .from("pledges")
    .insert({
      feature_id: featureId, demo_user_id: demoUserId, stripe_customer_id: card.customerId,
      stripe_payment_method_id: card.paymentMethodId, amount_cents: feature.pledge_price_cents,
      currency: loc.currency, charge_amount: loc.price, locale: loc.code, status: "pledged",
    })
    .select("*")
    .single();
  if (inserted.error) throw new Error(inserted.error.message);

  await supabaseAdmin.rpc("increment_committed", { p_feature_id: featureId, p_amount: feature.pledge_price_cents });
  await triggerAutoBuildIfReady(featureId);
  await logActivity("setup", `⚡ One-click pledge: reused saved ${card.brand} •••• ${card.last4} (${card.paymentMethodId.slice(0, 12)}…) — $0.00 charged today`, featureId);
  await logActivity("pledge", `${demoUserId} pledged ${formatMoney(loc.price, loc.currency)} (${loc.country}) to "${feature.title}" with the saved card, no Checkout`, featureId);
  return inserted.data as Pledge;
}
