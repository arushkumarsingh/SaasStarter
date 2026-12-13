# SaasStarter

**Pre-orders for software features.** Instead of free upvotes, users pledge $5 for a locked feature with Stripe Checkout in **Setup Mode** ($0.00 today). When the PM clicks **Ship Feature**, the backend fires an **off-session PaymentIntent** for every pledger, and the `payment_intent.succeeded` webhook unlocks the feature live in the user's feed. If the team doesn't ship within **30 days**, the pledge expires and the saved card is **detached in Stripe**, so it can never be charged.

- Live: https://saasstarter-app.vercel.app/app (feed; landing at /) · https://saasstarter-app.vercel.app/admin (PM dashboard)
- Product spec, stage script and build plan: [`docs/`](docs/)

## Stripe primitives used

| Primitive | Where |
|---|---|
| Checkout Session, `mode: "setup"` | `POST /api/pledge`: saves the card, $0 charged, collects billing address |
| SetupIntent + saved PaymentMethod | `checkout.session.completed` → pledge row with `pm_…` |
| Off-session PaymentIntent (`off_session: true, confirm: true`) | Ship workflow, one per pledge, idempotency key per pledge |
| Webhooks (signature verified) | `POST /api/stripe/webhook`: `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed` |
| Payment Links | Generated automatically when a card declines at ship time. Paying it unlocks via the same webhook |
| PaymentMethod detach | 30-day trust rule: expired pledges can't be charged |

## Trust rules the software enforces

1. **$0 until ship.** Cards are only saved (Setup Mode). Charging happens only inside the ship workflow.
2. **30-day hard expiry.** `pledge/created` → Inngest sleeps until the deadline → if still unshipped: pledge `expired`, committed $ released, card detached. `/api/ship` refuses to charge after the deadline.
3. **Never double-charge.** Each charge uses Stripe idempotency key `saasstarter-charge-<pledgeId>`. Every state change is a conditional UPDATE, so webhook and inline paths can race safely.
4. **Declines recover themselves.** `payment_intent.payment_failed` keeps the feature locked and creates a Stripe Payment Link. Paying it fires `payment_intent.succeeded`, which unlocks.

## Architecture

```
Feed (/) ──POST /api/pledge──► Stripe Checkout (setup) ──redirect──► POST /api/pledge/confirm ─┐
                                        └── checkout.session.completed webhook ──────────────┤ idempotent
                                                                                             ▼
PM (/admin) ──POST /api/ship──► Inngest `feature/shipped` (or inline fallback)          Supabase Postgres
                                  └─ step per pledge: off-session PaymentIntent           (features, pledges,
                                        └── payment_intent.succeeded webhook ──► charged   activity_log)
                                                                                             │ Realtime + 1.5s poll
Both screens ◄───────────────────────────────────────────────────────────────────────────────┘
```

- **Next.js 16** (App Router, Tailwind v4) on **Vercel**
- **Supabase**: Postgres + Realtime. RLS lets the browser key **read only**, and all writes use the server secret key.
- **Inngest**: durable ship batch + 30-day sleeper. If Inngest isn't configured or reachable, `/api/ship` runs the same workflow in-process, so the demo never stalls.

## Run locally

```bash
npm install
cp .env.example .env.local        # fill in values (quote any value containing '#')
npm run db:setup                  # applies supabase/schema.sql (tables, RLS, realtime, seed)
npm run dev                       # http://localhost:3000

# webhooks (separate terminal). Copy the printed whsec_… into STRIPE_WEBHOOK_SECRET
stripe listen --forward-to localhost:3000/api/stripe/webhook \
  --events checkout.session.completed,payment_intent.succeeded,payment_intent.payment_failed

# optional: Inngest dev server (separate terminal); otherwise ship runs inline
npm run inngest:dev               # UI at http://localhost:8288
```

Backend end-to-end test (real Stripe sandbox + Supabase): `BASE_URL=http://localhost:3000 npm run test:e2e`.
It covers: saved card → ship → charge → unlock; a decline → recovery Payment Link; 30-day expiry → card detached.

Test cards: `4242 4242 4242 4242` (success). To demo a decline at ship time, pledge with `4000 0000 0000 0341` (saves fine, fails off-session).

> **Stripe India accounts:** export (cross-border) charges require the customer's name and billing address. Checkout and the recovery Payment Links therefore collect the billing address, which is copied onto the Customer.

## Deploy (Vercel)

1. `vercel link`, then add env vars from `.env.example` to Production (`NEXT_PUBLIC_APP_URL=https://saasstarter-app.vercel.app`, no `INNGEST_DEV`).
2. Stripe Dashboard (test mode) → Developers → Webhooks → endpoint `https://saasstarter-app.vercel.app/api/stripe/webhook` with the 3 events above → put `whsec_…` in `STRIPE_WEBHOOK_SECRET` → redeploy.
3. Inngest: install the **Inngest Vercel integration** (sets `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY`, syncs `/api/inngest`). Connected: Ship and the 30-day sleeper run on Inngest Cloud (after a deploy, `PUT /api/inngest` forces a re-sync). Use **Simulate 30-day expiry** on `/admin` to demo the rule.
4. `GET /api/ship` reports which ship path is active (`inngest` / `inline`) and whether webhooks are configured.

## Demo checklist

1. Open `/` and `/admin` side by side. Click **Reset Demo** (bottom-right of `/admin`).
2. `/admin`: **Sort by Committed Revenue ($)**. AI-Slop Filter ($4,200) jumps to #1.
3. Feed: **🔒 AI-Slop Filter: Pre-order ($5)** → Pledge → card `4242…` → back on the feed it shows **⏳ Pledged**, and `/admin` ticks to **$4,205**.
4. `/admin`: **Ship Feature** on the AI-Slop row → the feed flips to **✅ Unlocked!** with no refresh → toggle ON → the slop posts vanish.
5. Show the Stripe Dashboard: the $0 SetupIntent and the $5 off-session PaymentIntent with `feature_id` metadata.
6. **Reset Demo** again before going on stage.
