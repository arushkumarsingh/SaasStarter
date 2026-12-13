-- SaasStarter schema. Idempotent: safe to re-run (drops and recreates demo tables).
drop table if exists saved_cards cascade;
drop table if exists activity_log cascade;
drop table if exists pledges cascade;
drop table if exists features cascade;

create table features (
  id text primary key,
  title text not null,
  description text not null,
  upvotes int not null default 0,
  pledge_price_cents int not null default 500,
  committed_cents int not null default 0,
  status text not null default 'open', -- 'open' | 'shipped'
  expires_at timestamptz not null default (now() + interval '30 days'),
  -- Autopilot: when committed_cents >= threshold_cents an agent builds the feature and opens a PR.
  threshold_cents int,
  build_status text not null default 'idle', -- idle|spawning|coding|testing|pr_open|merged|live
  sandbox_id text,
  pr_number int,
  pr_url text,
  pr_title text
);

create table pledges (
  id uuid primary key default gen_random_uuid(),
  feature_id text references features(id) on delete cascade,
  demo_user_id text not null default 'demo_user_1',
  stripe_customer_id text not null,
  stripe_checkout_session_id text unique,          -- idempotency key for webhook + redirect confirm
  stripe_setup_intent_id text,
  stripe_payment_method_id text,
  stripe_payment_intent_id text,
  recovery_url text,                                -- Payment Link generated when an off-session charge fails
  amount_cents int not null default 500,          -- USD-equivalent, used for the PM's committed-revenue totals
  currency text not null default 'usd',           -- currency the buyer is actually charged in (cross-border)
  charge_amount int,                              -- amount in that currency's minor units (null = amount_cents)
  locale text not null default 'en',
  status text not null default 'pledged', -- 'pledged' | 'charged' | 'failed' | 'expired'
  created_at timestamptz default now()
);

-- One saved card per demo user (set by the first Checkout) so later pledges are one click. Server-only; kept across demo resets.
create table saved_cards (
  demo_user_id text primary key,
  stripe_customer_id text not null,
  stripe_payment_method_id text not null,
  brand text,
  last4 text,
  updated_at timestamptz default now()
);

-- Live activity log shown at the bottom of /admin
create table activity_log (
  id bigint generated always as identity primary key,
  kind text not null,          -- 'setup' | 'pledge' | 'ship' | 'charge' | 'failed' | 'expired' | 'reset' | 'info'
  message text not null,
  feature_id text,
  created_at timestamptz default now()
);

-- Atomic increment so concurrent webhooks never lose a pledge
create or replace function increment_committed(p_feature_id text, p_amount int)
returns void language sql as $$
  update features set committed_cents = committed_cents + p_amount where id = p_feature_id;
$$;

create or replace function adjust_upvotes(p_feature_id text, p_delta int)
returns void language sql as $$
  update features set upvotes = greatest(0, upvotes + p_delta) where id = p_feature_id;
$$;

-- RLS: browsers (publishable/anon key) may only READ. All writes go through the server's secret key.
alter table features enable row level security;
alter table pledges enable row level security;
alter table activity_log enable row level security;
alter table saved_cards enable row level security; -- no policies: only the server secret key can touch it
create policy "public read features" on features for select using (true);
create policy "public read pledges" on pledges for select using (true);
create policy "public read activity" on activity_log for select using (true);
grant select on features, pledges, activity_log to anon, authenticated;
grant all on features, pledges, activity_log to service_role;
grant all on saved_cards to service_role;
grant execute on function increment_committed(text, int) to service_role;
grant execute on function adjust_upvotes(text, int) to service_role;

-- Realtime so both demo windows update without refresh
do $$
begin
  begin alter publication supabase_realtime add table features; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table pledges; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table activity_log; exception when duplicate_object then null; end;
end $$;
alter table pledges replica identity full;

-- Seed roadmap (fake upvotes vs. real committed dollars)
insert into features (id, title, description, upvotes, pledge_price_cents, committed_cents, threshold_cents) values
  ('mind_blown_reaction', 'Add "Mind-Blown 🤯" Post Reaction', 'A brand new emoji reaction for thought leadership posts.', 2410, 500, 0, null),
  ('mini_games_leaderboard', 'Daily Mini-Games Leaderboard', 'Compete with your connections on daily word puzzles.', 1890, 500, 1000, null),
  ('animated_banners', 'Animated Profile Banner Themes', 'Add glowing CSS gradients to your profile header.', 1540, 500, 500, null),
  ('ai_slop_filter', 'AI-Slop & Humblebrag Filter', 'Automatically hide AI-generated hustle-porn and "Agree? 👇" posts.', 64, 500, 99999500, 100000000),
  ('bs_translator', 'Corporate BS Translator', '1-click translate job descriptions and posts into plain English.', 51, 500, 315000, null),
  ('ghost_job_detector', 'Ghost Job Detector', 'Flag listings reposted 3+ times in 60 days with zero recruiter activity.', 43, 500, 240000, null),
  ('dark_mode', 'Dark Mode for the Feed', 'A full dark theme for your whole feed. Easy on the eyes at 2 AM.', 1720, 500, 1000, null);

insert into activity_log (kind, message) values ('info', 'Roadmap seeded — 7 features, $1,005,575 committed.');

notify pgrst, 'reload schema';
