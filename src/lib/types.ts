export type FeatureStatus = "open" | "shipped";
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
