-- SaasStarter schema. Idempotent: safe to re-run (drops and recreates demo tables).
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
  expires_at timestamptz not null default (now() + interval '30 days')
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

-- RLS: browsers (publishable/anon key) may only READ. All writes go through the server's secret key.
alter table features enable row level security;
alter table pledges enable row level security;
alter table activity_log enable row level security;
create policy "public read features" on features for select using (true);
create policy "public read pledges" on pledges for select using (true);
create policy "public read activity" on activity_log for select using (true);
grant select on features, pledges, activity_log to anon, authenticated;
grant all on features, pledges, activity_log to service_role;
grant execute on function increment_committed(text, int) to service_role;

-- Realtime so both demo windows update without refresh
do $$
begin
  begin alter publication supabase_realtime add table features; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table pledges; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table activity_log; exception when duplicate_object then null; end;
end $$;
alter table pledges replica identity full;

-- Seed roadmap (fake upvotes vs. real committed dollars)
insert into features (id, title, description, upvotes, pledge_price_cents, committed_cents) values
  ('mind_blown_reaction', 'Add "Mind-Blown 🤯" Post Reaction', 'A brand new emoji reaction for thought leadership posts.', 2410, 500, 0),
  ('mini_games_leaderboard', 'Daily Mini-Games Leaderboard', 'Compete with your connections on daily word puzzles.', 1890, 500, 1000),
  ('animated_banners', 'Animated Profile Banner Themes', 'Add glowing CSS gradients to your profile header.', 1540, 500, 500),
  ('ai_slop_filter', 'AI-Slop & Humblebrag Filter', 'Automatically hide AI-generated hustle-porn and "Agree? 👇" posts.', 64, 500, 420000),
  ('bs_translator', 'Corporate BS Translator', '1-click translate job descriptions and posts into plain English.', 51, 500, 315000),
  ('ghost_job_detector', 'Ghost Job Detector', 'Flag listings reposted 3+ times in 60 days with zero recruiter activity.', 43, 500, 240000);

insert into activity_log (kind, message) values ('info', 'Roadmap seeded — 6 features, $9,755 committed.');

notify pgrst, 'reload schema';
