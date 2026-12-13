export type FeatureStatus = "open" | "shipped";
export type BuildStatus = "idle" | "spawning" | "coding" | "testing" | "pr_open" | "merged" | "live";
export type PledgeStatus = "pledged" | "charged" | "failed" | "expired";

export interface Feature {
  id: string;
  title: string;
  description: string;
  upvotes: number;
  pledge_price_cents: number;
  committed_cents: number;
  status: FeatureStatus;
  expires_at: string;
  threshold_cents: number | null;
  build_status: BuildStatus;
  sandbox_id: string | null;
  pr_number: number | null;
  pr_url: string | null;
  pr_title: string | null;
}

export interface Pledge {
  id: string;
  feature_id: string;
  demo_user_id: string;
  stripe_customer_id: string;
  stripe_checkout_session_id: string | null;
  stripe_setup_intent_id: string | null;
  stripe_payment_method_id: string | null;
  stripe_payment_intent_id: string | null;
  recovery_url: string | null;
  amount_cents: number;
  currency: string;
  charge_amount: number | null;
  locale: string;
  status: PledgeStatus;
  created_at: string;
}

export interface ActivityEntry {
  id: number;
  kind: string;
  message: string;
  feature_id: string | null;
  created_at: string;
}

export const DEMO_USER_ID = "demo_user_1";

export const formatUsd = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Formats an amount in a currency's minor units (handles zero-decimal currencies like JPY/KRW). */
export function formatMoney(minor: number, currency: string, tag = "en-US") {
  const cur = currency.toUpperCase();
  const nf = new Intl.NumberFormat(tag, { style: "currency", currency: cur });
  const digits = nf.resolvedOptions().maximumFractionDigits ?? 2;
  const value = minor / 10 ** digits;
  return new Intl.NumberFormat(tag, {
    style: "currency",
    currency: cur,
    minimumFractionDigits: Number.isInteger(value) ? 0 : digits,
    maximumFractionDigits: digits,
  }).format(value);
}
