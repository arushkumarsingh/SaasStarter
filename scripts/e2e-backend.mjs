// Backend E2E: saved card → Ship → off-session charge → unlock; decline → Payment Link; 30-day expiry → card detached.
// Usage: BASE_URL=http://localhost:3000 npm run test:e2e   (dev server + `stripe listen` running)
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv"; dotenv.config({ path: ".env.local", quiet: true });
const BASE = process.env.BASE_URL || "http://localhost:3000";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const post = (p, b) => fetch(BASE + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b ?? {}) }).then(async r => ({ status: r.status, body: await r.json() }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function savedCard(pmToken) {
  const c = await stripe.customers.create({ name: "Alex Rivera", address: { line1: "1 Market St", city: "San Francisco", state: "CA", postal_code: "94105", country: "US" }, metadata: { demoUserId: "demo_user_1" } });
  const pm = await stripe.paymentMethods.attach(pmToken, { customer: c.id });
  return { customer: c.id, pm: pm.id, si: null };
}
async function pledge(featureId, pmToken) {
  const s = await savedCard(pmToken);
  const { data, error } = await db.from("pledges").insert({ feature_id: featureId, stripe_customer_id: s.customer, stripe_payment_method_id: s.pm, stripe_setup_intent_id: s.si, amount_cents: 500 }).select().single();
  if (error) throw error;
  await db.rpc("increment_committed", { p_feature_id: featureId, p_amount: 500 });
  return data;
}
async function waitStatus(id, want, ms = 25000) {
  const t = Date.now();
  while (Date.now() - t < ms) { const { data } = await db.from("pledges").select("*").eq("id", id).single(); if (data.status === want) return data; await sleep(1000); }
  const { data } = await db.from("pledges").select("*").eq("id", id).single(); return data;
}
const feat = async id => (await db.from("features").select("*").eq("id", id).single()).data;

console.log("reset", (await post("/api/demo/reset")).status);
// A: success path
const a = await pledge("ai_slop_filter", "pm_card_visa");
console.log("A committed after pledge", (await feat("ai_slop_filter")).committed_cents);
console.log("A ship", JSON.stringify((await post("/api/ship", { featureId: "ai_slop_filter" })).body).slice(0, 160));
const a2 = await waitStatus(a.id, "charged");
console.log("A status:", a2.status, a2.stripe_payment_intent_id, "feature:", (await feat("ai_slop_filter")).status);
console.log("A ship again", (await post("/api/ship", { featureId: "ai_slop_filter" })).status);
// B: decline at ship time
const b = await pledge("bs_translator", "pm_card_chargeCustomerFail");
await post("/api/ship", { featureId: "bs_translator" });
const b2 = await waitStatus(b.id, "failed");
await sleep(2500);
const b3 = (await db.from("pledges").select("*").eq("id", b.id).single()).data;
console.log("B status:", b3.status, "recovery:", b3.recovery_url);
// C: 30-day expiry
const c = await pledge("ghost_job_detector", "pm_card_visa");
console.log("C expire", JSON.stringify((await post("/api/demo/expire", { featureId: "ghost_job_detector" })).body));
const c2 = (await db.from("pledges").select("*").eq("id", c.id).single()).data;
const pm = await stripe.paymentMethods.retrieve(c2.stripe_payment_method_id);
console.log("C status:", c2.status, "pm customer after:", pm.customer, "committed:", (await feat("ghost_job_detector")).committed_cents);
const { data: log } = await db.from("activity_log").select("kind,message").order("id");
for (const l of log) console.log(" ", l.kind.padEnd(8), l.message.slice(0, 150));
