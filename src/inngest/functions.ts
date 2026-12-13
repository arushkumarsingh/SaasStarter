import { inngest } from "@/lib/inngest";
import { STAGES, runStage } from "@/lib/autobuild";
import { webhooksEnabled } from "@/lib/stripe";
import { chargePledge, ensureChargeRecorded, expirePledge, fetchPendingPledges, getFeature, logActivity, markFeatureShipped } from "@/lib/pledges";

/**
 * feature/shipped → mark shipped, then fire one off-session PaymentIntent per pledge.
 * Each charge is its own durable step: a crash or timeout mid-batch resumes without
 * double-charging (steps are memoized + Stripe idempotency keys per pledge).
 */
export const shipFeature = inngest.createFunction(
  { id: "ship-feature", name: "Ship Feature → charge pledgers", triggers: [{ event: "feature/shipped" }] },
  async ({ event, step }) => {
    const featureId = event.data.featureId as string;

    await step.run("mark-feature-shipped", () => markFeatureShipped(featureId));
    const pledges = await step.run("fetch-pending-pledges", () => fetchPendingPledges(featureId));
    if (!pledges.length) {
      await step.run("log-no-pledges", () => logActivity("info", `No pending pledges to charge for "${featureId}"`, featureId));
      return { charged: 0 };
    }

    const outcomes = [];
    for (const pledge of pledges) {
      // When webhooks are wired, payment_intent.succeeded performs the unlock; otherwise record inline.
      outcomes.push(await step.run(`charge-pledge-${pledge.id}`, () => chargePledge(pledge, !webhooksEnabled())));
    }
    // Safety net in case the webhook never arrives (no-op when it already unlocked).
    const succeeded = outcomes.filter((o) => o.status === "succeeded");
    if (succeeded.length && webhooksEnabled()) {
      await step.sleep("grace-period-for-webhook", "5s");
      for (const o of succeeded)
        await step.run(`verify-unlock-${o.paymentIntentId}`, () => ensureChargeRecorded(o.paymentIntentId!));
    }
    return { featureId, outcomes };
  },
);

/**
 * pledge/created → sleep until the feature's 30-day deadline. If it still hasn't
 * shipped, the pledge expires and the saved card is detached (never charged).
 */
export const expireUnshippedPledge = inngest.createFunction(
  { id: "expire-unshipped-pledge", name: "30-day pledge expiry", triggers: [{ event: "pledge/created" }] },
  async ({ event, step }) => {
    const { pledgeId, featureId } = event.data as { pledgeId: string; featureId: string };
    const feature = await step.run("load-deadline", () => getFeature(featureId));
    const deadline = feature?.expires_at ?? new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    await step.sleepUntil("wait-until-deadline", deadline);
    const expired = await step.run("expire-if-unshipped", () => expirePledge(pledgeId));
    return { pledgeId, expired };
  },
);


/** feature/threshold-hit → sandbox → agent → tests → PR → merge, one durable step per stage. */
export const autoBuildFeature = inngest.createFunction(
  { id: "autobuild-feature", name: "Threshold hit → agent builds feature → PR", triggers: [{ event: "feature/threshold-hit" }] },
  async ({ event, step }) => {
    const featureId = event.data.featureId as string;
    for (const s of STAGES) {
      await step.run(`stage-${s.status}`, () => runStage(featureId, s.status));
      if (s.pauseMs) await step.sleep(`pause-after-${s.status}`, `${Math.round(s.pauseMs / 1000)}s`);
    }
    return { featureId, status: "merged" };
  },
);

export const functions = [shipFeature, expireUnshippedPledge, autoBuildFeature];
