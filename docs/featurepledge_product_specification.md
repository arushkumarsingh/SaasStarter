# FeaturePledge — Product Specification (Hackathon Demo Scope)

> **CRITICAL FOR AGENT / BUILDER:** This is a **hackathon prototype built strictly for a 95-second live demo**, NOT a production SaaS deployment.
> * **DO NOT** build user authentication, login screens, email verification, multi-tenancy, or cloud deployment pipelines.
> * **DO NOT** over-engineer the database—use a single local SQLite file or JSON file (`db.json`) so state persists across redirects and resets in 1 click.
> * **DO** prioritize visual polish on the two demo screens, rock-solid Stripe Sandbox integration, and zero-refresh live UI updates.

## 1. Core Concept

**FeaturePledge** is a "Skin-in-the-Game" Product Roadmap embedded inside a **LinkedIn Feed Clone**. Instead of free upvotes, users pre-order locked features for **$5** using Stripe Checkout in **Setup Mode** (**$0 charged today**). When the PM clicks **"Ship Feature"** on the Admin Dashboard, the backend fires an **Off-Session PaymentIntent** via Stripe, and the `payment_intent.succeeded` webhook automatically unlocks the feature live in the user's feed.

---

## 2. Two-Screen Architecture

### Screen 1: Consumer App — LinkedIn Feed Clone (`/`)
A clean, recognizable LinkedIn-style feed for a hardcoded demo user (`demo_user_1`, *"Alex Rivera — Senior PM"*).

* **Top Feature Bar (The Hook):**
  * Displays the locked feature toggle: **`🔒 AI-Slop Filter — Pre-order ($5)`**.
  * **3 Visual States:**
    1. `LOCKED`: Clicking opens the **FeaturePledge Modal** explaining: *"Pre-order for $5. $0.00 charged today. Auto-expires in 30 days if we don't ship."* + **"Pledge $5 via Stripe"** button.
    2. `PLEDGED`: Shows **`⏳ Pledged ($5) — Waiting for Ship`** (card saved, not yet charged).
    3. `UNLOCKED`: Automatically flips live (via 1-second polling) to **`✅ AI-Slop Filter — Unlocked!`** with an interactive **ON/OFF toggle switch**.
* **The Feed (4 Hardcoded Posts):**
  * **Post 1 (Real):** Engineering/open-source launch post (stays visible when filter is ON).
  * **Post 2 (AI-Slop — `isAiSlop: true`):** *"I fired my dog yesterday. Here are 7 lessons it taught me about B2B SaaS growth. Agree? 👇 #hustle #grindset"* (smoothly disappears when filter is ON).
  * **Post 3 (Real):** Genuine London/US engineering job post with transparent salary (stays visible when filter is ON).
  * **Post 4 (AI-Slop — `isAiSlop: true`):** *"Unpopular opinion: If you aren't waking up at 3:45 AM to cold-email VCs, you don't want it badly enough. Repost if you're a founder 🚀"* (smoothly disappears when filter is ON).
* **Secondary Locked Feature (Visual Depth Only):**
  * A small locked **`🔒 Translate Corporate BS ($5)`** button on Post 2/4 so judges see multiple features can be pledged, even though the main demo focuses on the **AI-Slop Filter**.

### Screen 2: PM / Admin Dashboard (`/admin`)
The Product Manager's control center showing real dollar demand vs. fake upvotes.

* **Header Controls:**
  * **Sort Toggle:** `Sort by Upvotes` (default on load) vs. `Sort by Committed Revenue ($)`.
  * **Reset Demo Button:** Small subtle button in the top-right corner that resets `demo_user_1` back to `LOCKED` and resets the `AI-Slop Filter` status back to `OPEN` so the demo can be rehearsed endlessly.
* **Roadmap Table / Cards (Pre-seeded with realistic numbers):**
  1. **Add "Mind-Blown 🤯" Reaction** — `2,410 upvotes` | `$0 pledged` | Status: `OPEN`
  2. **Daily Mini-Games Leaderboard** — `1,890 upvotes` | `$10 pledged` | Status: `OPEN`
  3. **Animated Profile Banner Themes** — `1,540 upvotes` | `$5 pledged` | Status: `OPEN`
  4. **AI-Slop & Humblebrag Filter** — `64 upvotes` | `$4,200 pledged` *(ticks up to `$4,205` live when demo user pledges)* | Badge: `30-Day Expiry` | Action: **`🚀 Ship Feature (Trigger Billing)`**
  5. **Corporate BS Translator** — `51 upvotes` | `$3,150 pledged` | Status: `OPEN`
  6. **Ghost Job Detector** — `44 upvotes` | `$2,600 pledged` | Status: `OPEN`
* **Live Activity Log (Bottom of `/admin`):**
  * Shows real-time events as they happen during the demo (e.g., `SetupIntent saved card pm_... ($0.00)`, `Off-session PaymentIntent pi_... succeeded ($5.00)`, `Webhook unlocked feature for demo_user_1`). Judges love seeing this proof live.

---

## 3. Out of Scope (Strictly Do NOT Build for Hackathon)
* User signup, login, passwords, or JWTs.
* Real LinkedIn scraping or AI/LLM API calls (hardcoded posts with `isAiSlop: true/false` are instant and 100% reliable on stage).
* Email sending (just log/display the Payment Link fallback in the Activity Log if a card fails).
* Production hosting, Docker, CI/CD, or multi-user concurrency.