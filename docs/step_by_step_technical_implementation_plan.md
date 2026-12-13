## Stack (Vercel-Deployable, Zero-Ops Hackathon Build)

* **App & API:** Next.js (App Router, TypeScript, Tailwind CSS) deployed on **Vercel**
* **Database & Realtime:** **Supabase** (Postgres + Realtime for instant live UI unlock without page refresh)
* **Payments:** **Stripe Sandbox** (`Checkout` in Setup Mode + `SetupIntents` + Off-Session `PaymentIntents` + `Webhooks`)
* **Async Job Runner:** **Inngest** (handles the "Ship Feature" batch off-session charging + 30-day expiry rule cleanly inside Vercel serverless limits)

---

## Step 1: Bootstrap Project & Environment Variables

1. Scaffold the Next.js app and install dependencies:
```bash
npx create-next-app@latest featurepledge --ts --tailwind --app --src-dir
cd featurepledge
npm install stripe @supabase/supabase-js inngest lucide-react

```


2. Create `.env.local` (and add the exact same keys in **Vercel Project Settings -> Environment Variables**):
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000 # Replace with https://your-app.vercel.app on Vercel
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

```



---

## Step 2: Set Up Supabase Schema, Realtime & Seed Data

Run this SQL once in the **Supabase SQL Editor** (disable RLS on these tables for hackathon speed):

```sql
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
  stripe_payment_method_id text,
  stripe_payment_intent_id text,
  amount_cents int not null default 500,
  status text not null default 'pledged', -- 'pledged' | 'charged' | 'failed' | 'expired'
  created_at timestamptz default now()
);

-- Enable Realtime so the Left Window unlocks live without refresh
alter publication supabase_realtime add table features;
alter publication supabase_realtime add table pledges;

-- Seed roadmap (fake upvotes vs. real committed dollars)
insert into features (id, title, description, upvotes, pledge_price_cents, committed_cents) values
  ('mind_blown_reaction', 'Add "Mind-Blown 🤯" Post Reaction', 'A brand new emoji reaction for thought leadership posts.', 2410, 500, 0),
  ('mini_games_leaderboard', 'Daily Mini-Games Leaderboard', 'Compete with your connections on daily word puzzles.', 1890, 500, 1000),
  ('animated_banners', 'Animated Profile Banner Themes', 'Add glowing CSS gradients to your profile header.', 1540, 500, 500),
  ('ai_slop_filter', 'AI-Slop & Humblebrag Filter', 'Automatically hide AI-generated hustle-porn and "Agree? 👇" posts.', 64, 500, 420000),
  ('bs_translator', 'Corporate BS Translator', '1-click translate job descriptions and posts into plain English.', 51, 500, 315000),
  ('ghost_job_detector', 'Ghost Job Detector', 'Flag listings reposted 3+ times in 60 days with zero recruiter activity.', 43, 500, 240000);

```

---

## Step 3: Shared Clients (`src/lib/`)

1. **`src/lib/stripe.ts`:** Initialize `new Stripe(process.env.STRIPE_SECRET_KEY!)`.
2. **`src/lib/supabase.ts`:** Export:
* `supabaseClient` (using `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`) for frontend Realtime.
* `supabaseAdmin` (using `SUPABASE_SERVICE_ROLE_KEY`) for API routes, webhooks, and Inngest functions.


3. **`src/lib/inngest.ts`:** Initialize `export const inngest = new Inngest({ id: 'featurepledge' })`.

---

## Step 4: Build Stripe Setup Mode & Webhook Routes

1. **`POST /api/pledge` (`src/app/api/pledge/route.ts`):**
* Accepts `{ featureId, demoUserId = 'demo_user_1' }`.
* Creates a Stripe Customer (`stripe.customers.create({ metadata: { demoUserId } })`).
* Creates a Checkout Session in **Setup Mode** (`$0.00` charged today):
```ts
const session = await stripe.checkout.sessions.create({
  mode: 'setup',
  currency: 'usd',
  customer: customer.id,
  payment_method_types: ['card'],
  metadata: { featureId, demoUserId },
  success_url: `${process.env.NEXT_PUBLIC_APP_URL}/?pledge_success=1&session_id={CHECKOUT_SESSION_ID}`,
  cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/?pledge_canceled=1`,
});

```


* Returns `{ url: session.url }`.


2. **`POST /api/stripe/webhook` (`src/app/api/stripe/webhook/route.ts`):**
* Verify signature with `await req.text()` and `stripe.webhooks.constructEvent(...)`.
* **`checkout.session.completed`:**
* Retrieve the `SetupIntent` (`stripe.setupIntents.retrieve(session.setup_intent)`), grab `payment_method`.
* Insert row into `pledges` with `status: 'pledged'`, `stripe_customer_id`, `stripe_payment_method_id`.
* Increment `features.committed_cents` by `500` (`$5.00`).
* *(Optional)* Send an Inngest event `pledge/created` to schedule the 30-day auto-expiry check.


* **`payment_intent.succeeded`:**
* Read `pledgeId` and `featureId` from `paymentIntent.metadata`.
* Update `pledges` set `status = 'charged'`, `stripe_payment_intent_id = paymentIntent.id`.
* Because Supabase Realtime is enabled on `pledges`, the Left Window **instantly unlocks the feature live**.


* **`payment_intent.payment_failed`:**
* Update `pledges` set `status = 'failed'`.
* Generate a fallback Stripe Payment Link (or log the recovery URL) to show judges how failed off-session cards are handled.





---

## Step 5: Build the Inngest "Ship Feature" Workflow

1. **`src/inngest/functions.ts`:**
* Create `shipFeature` listening to event `feature/shipped` (`{ featureId }`):
* `step.run('mark-feature-shipped')`: Update `features` set `status = 'shipped'`.
* `step.run('fetch-pending-pledges')`: Query `pledges` where `feature_id = featureId` and `status = 'pledged'`.
* For each pledge, `step.run(\`charge-pledge-${pledge.id}`)`:
```ts
await stripe.paymentIntents.create({
  amount: pledge.amount_cents,
  currency: 'usd',
  customer: pledge.stripe_customer_id,
  payment_method: pledge.stripe_payment_method_id,
  off_session: true,
  confirm: true,
  metadata: { pledgeId: pledge.id, featureId },
});

```




* *(Optional 10-line trust rule)* Create `expireUnshippedPledge` listening to `pledge/created` that uses `step.sleep('wait-30-days', '30d')` and marks the pledge `'expired'` if the feature is still `'open'`.


2. **`src/app/api/inngest/route.ts`:**
* Export `GET`, `POST`, `PUT` using `serve({ client: inngest, functions: [shipFeature, expireUnshippedPledge] })`.


3. **`POST /api/ship` (`src/app/api/ship/route.ts`):**
* Called by the PM Dashboard's **"Ship Feature"** button.
* Fires `await inngest.send({ name: 'feature/shipped', data: { featureId } })` and returns `200 OK`.


4. **`POST /api/demo/reset` (`src/app/api/demo/reset/route.ts`):**
* Deletes all rows in `pledges` for `demo_user_1`, resets `ai_slop_filter` back to `status = 'open'` and `committed_cents = 420000`. Essential for instant stage rehearsal resets.



---

## Step 6: Build the Two Demo Screens (Zero Auth, Hardcoded `demo_user_1`)

1. **Left Window — Consumer App (`src/app/page.tsx`):**
* Clean LinkedIn feed layout with 4 hardcoded posts (2 real tech posts, 2 tagged `isAiSlop: true` cringe posts like *"I fired my dog—here's what it taught me about B2B SaaS. Agree? 👇"*).
* Top bar houses the **AI-Slop Filter** control with 3 states driven by `pledges` (subscribed via Supabase Realtime + 1.5s polling fallback for 100% stage reliability):
* **No pledge:** `🔒 AI-Slop Filter — Pre-order ($5)` -> opens modal explaining *"$0 charged today. Only charged if we ship within 30 days."* -> calls `POST /api/pledge` and redirects to Stripe Checkout.
* **`status === 'pledged'`:** `⏳ Pledged ($5) — Waiting for Ship` (yellow pill).
* **`status === 'charged'`:** `✅ AI-Slop Filter — Unlocked!` (green interactive toggle). Flipping it **ON** filters out all `isAiSlop: true` posts with a smooth transition.




2. **Right Window — PM Dashboard (`src/app/admin/page.tsx`):**
* Subscribes to `features` via Supabase Realtime so `$4,200` ticks to `$4,205` live the second Checkout finishes.
* Top toggle: **`Sort by Upvotes`** (default on load) vs **`Sort by Committed Revenue ($)`**.
* Each row shows: Feature Title, Upvote Count, Committed Revenue (`$`), 30-Day Expiry badge, and a **"Ship Feature (Charge Pledgers)"** button calling `POST /api/ship`.
* Subtle **"Reset Demo"** button in the bottom-right footer calling `POST /api/demo/reset`.



---

## Step 7: Deploy to Vercel & Wire Live Webhooks

1. Push the repo to GitHub and import it into **Vercel**. Add all env vars from Step 1 (updating `NEXT_PUBLIC_APP_URL` to your `https://<project>.vercel.app` domain) and deploy.
2. **Connect Inngest to Vercel:**
* Install the **Inngest Vercel Integration** from the Vercel Marketplace (auto-syncs `/api/inngest` and sets `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY` on every deploy).
* In Vercel Project Settings -> **Deployment Protection**, disable protection (or configure Protection Bypass) so Inngest and Stripe webhooks aren't blocked by Vercel auth.


3. **Register Stripe Webhook (Sandbox):**
* In Stripe Dashboard (Test Mode) -> **Developers -> Webhooks -> Add endpoint**.
* Endpoint URL: `https://<project>.vercel.app/api/stripe/webhook`.
* Events: `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed`.
* Copy the generated `whsec_...` into Vercel's `STRIPE_WEBHOOK_SECRET` env var and **redeploy**.



---

## Step 8: 60-Second Pre-Stage Smoke Test

1. Open `https://<project>.vercel.app` (Left Window) and `https://<project>.vercel.app/admin` (Right Window) side-by-side.
2. Click **Reset Demo** on `/admin`.
3. Click **Pre-order ($5)** on the Left Window -> pay with `4242 4242 4242 4242` -> verify Right Window ticks to `$4,205` automatically.
4. Click **Ship Feature** on `/admin` -> verify Inngest executes `shipFeature` -> verify Left Window flips to **Unlocked** without refreshing -> flip toggle ON and watch AI-slop posts vanish.
5. Click **Reset Demo** one last time so you're ready to walk on stage.