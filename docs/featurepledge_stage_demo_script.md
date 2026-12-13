# FeaturePledge — Stage Demo Script (Hackathon Demo Only)

> **Hackathon Goal:** Deliver a tight, 95-second live demo with a clear **magic moment** (Stripe Setup Mode $\rightarrow$ Off-Session PaymentIntent $\rightarrow$ Live Webhook UI Unlock). Everything is built strictly for a smooth live demo, not production deployment.

## 1. Pre-Stage Screen Setup

Set up **two browser windows side-by-side** on the projector so judges see both sides react simultaneously without tab-switching. Keep the **Stripe Sandbox Dashboard (Payments tab)** open in a background tab.

* **Left Window (`http://localhost:3000/`):** A clean **LinkedIn Feed Clone** showing 4 posts:
  * 2 genuinely useful posts (e.g., an open-source launch, a real London engineering role).
  * 2 painfully obvious AI-slop posts (*"I fired my dog—here's what it taught me about B2B SaaS. Agree? 👇"*).
  * Right at the top of the feed sits a locked pill: **`🔒 AI-Slop Filter — Pre-order ($5)`**.
* **Right Window (`http://localhost:3000/admin`):** The **FeaturePledge PM Dashboard**, initially **sorted by Upvotes** so the fake noise sits at the top:
  * *Add "Mind-Blown 🤯" Reaction* — **2,410 upvotes** | **$0 pledged**
  * *Daily Mini-Games Leaderboard* — **1,890 upvotes** | **$10 pledged**
  * *AI-Slop & Humblebrag Filter* — **64 upvotes** | **$4,200 pledged**
  * *Corporate BS Translator* — **51 upvotes** | **$3,150 pledged**

---

## 2. The 95-Second Live Stage Script

| Time | What You Say | What You Click / Show |
| :--- | :--- | :--- |
| **0:00–0:20**<br>*The Hook* | *"Every PM in this room has a Trello or Canny board with 2,000 upvotes on a feature. You spend two sprints building it, ship it, and nobody pays. Why? Because upvotes are free, and free feedback is a lie. We built **FeaturePledge**—pre-orders for software features, embedded right where users feel the pain."* | Point to the **Right Window** (sorted by Upvotes). Click **"Sort by Committed Revenue ($)"**. Watch *"Mind-Blown Reaction"* sink to the bottom and **"AI-Slop Filter ($4,200)"** jump to #1. |
| **0:20–0:45**<br>*The Pre-Order* | *"Here's a LinkedIn feed we all suffer through every morning. Right at the top is a locked feature: **AI-Slop Filter**. Instead of clicking a meaningless upvote, the user puts their card down to pre-order it for $5. Notice Stripe Checkout is in **Setup Mode**—$0.00 charged today. And there's a hard 30-day expiry: if the team doesn't ship, the pledge dies and the card is never charged."* | On the **Left Window**, click **`🔒 AI-Slop Filter`**. Click **"Pre-order for $5"**. Complete Stripe Checkout (`$0.00 due today`) with test card `4242...`. Redirects back: toggle now says **`⏳ Pledged ($5)`**, and the **Right Window** ticks live from `$4,200` $\rightarrow$ **`$4,205`**. |
| **0:45–1:15**<br>*The Magic Moment* | *"Now the PM sees $4,205 in guaranteed revenue, builds the feature, and merges the PR. Watch the left screen—I'm not going to touch or refresh it."*<br><br>*(Click Ship, pause 2 seconds for the unlock)*<br><br>*"Stripe just fired an off-session charge for $5, the webhook hit our backend, unlocked the entitlement in real time—and now..."* | On the **Right Window**, click **"Ship Feature"**. Off-session `PaymentIntent` fires $\rightarrow$ `payment_intent.succeeded` webhook updates the **Left Window** live to **`✅ AI-Slop Filter — Unlocked!`**. Flip the toggle **ON**—both cringe AI-slop posts vanish from the feed instantly. |
| **1:15–1:35**<br>*Stripe Proof & Close* | *"Under the hood, it's four Stripe primitives working together: Checkout in Setup Mode, Saved Payment Methods, Off-Session Payment Intents, and Webhooks—with automatic Payment Links if a card fails at ship time. Any global SaaS team can drop this in as a widget and turn their roadmap into a self-funding pre-order engine."* | Switch to the **Stripe Dashboard** tab for 8 seconds. Show the `$0.00` SetupIntent and the `$5.00` succeeded off-session PaymentIntent with `feature_id: ai_slop_filter` metadata. Stop talking and smile. |

---

## 3. Rapid-Fire Judge Q&A Cheat Sheet

* **"Isn't this just a public Trello or Canny board?"**
  * *"Trello tracks what your team guesses people want; dragging a card to 'Done' doesn't collect revenue or unlock the feature. FeaturePledge sits in front of your roadmap as a revenue gate—card saved at peak frustration, charged and unlocked automatically on ship."*
* **"Isn't this crowdfunding? Stripe restricts that."**
  * *"No—we're not raising funds for a third party or holding escrow. It's a direct SaaS feature pre-order between a software company and its own global customers using Stripe Setup Mode and off-session Payment Intents, where $0 is collected until the feature ships."*
* **"What happens if a user's card declines 3 weeks later when the feature ships?"**
  * *"We listen to `payment_intent.payment_failed`. The feature stays locked for that user, and we automatically generate a Stripe Payment Link so they can update their card and unlock it."*
* **"Who is your paying customer?"**
  * *"Global prosumer and B2B SaaS teams—indie tools, dev tools, Notion/Figma/Chrome extension makers selling to US and EU users—who want to validate paid add-ons before burning engineering sprints."*

---

## 4. 2-Minute Pre-Stage Checklist

* [ ] Click the hidden **"Reset Demo"** button in the PM dashboard to confirm the filter re-locks cleanly.
* [ ] Confirm `stripe listen --forward-to localhost:3000/api/webhooks/stripe` is running and returning `200 OK`.
* [ ] Copy `4242424242424242` to your clipboard.
* [ ] Pre-open the **Stripe Sandbox Dashboard -> Payments** tab in the background.