import "server-only";
import Stripe from "stripe";

// Server-only Stripe client (Sandbox / test mode keys).
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  appInfo: { name: "FeaturePledge", version: "0.1.0" },
});

// When a webhook secret is configured, Stripe webhooks are the source of truth for
// "charged" state. Without one (e.g. no `stripe listen`), the server records results inline.
export const webhooksEnabled = () => Boolean(process.env.STRIPE_WEBHOOK_SECRET);
