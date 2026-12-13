# SaasStarter: demo guide (95 seconds)

Two windows side by side. Left: https://saasstarter-app.vercel.app/app (feed; landing at /). Right: https://saasstarter-app.vercel.app/admin (PM dashboard).
Stripe Dashboard (test mode, Payments) in a background tab. Copy `4242424242424242`. Click **Reset Demo** first.

| Time | Screen | Say | Do |
|---|---|---|---|
| 0:00 | Admin | "Every PM has a board with 2,000 upvotes on a feature. You build it, ship it, nobody pays. Upvotes are free, so they lie." | Point at Mind-Blown: 2,410 upvotes, $0 |
| 0:15 | Admin | "Rank by committed dollars instead and the truth flips." | Click **Sort by Committed Revenue** |
| 0:25 | Feed | "I'm a user here. The AI-slop filter is locked. Instead of an upvote, I pre-order it." | Click **Pre-order ($5)** |
| 0:35 | Modal | "$0.00 today. Charged only if they ship. If they don't ship in 30 days, it expires and the card is removed." | Click **Pledge $5 via Stripe** |
| 0:45 | Checkout | "Stripe Checkout in Setup Mode. It saves the card and charges nothing." | Pay with 4242, any date, any CVC |
| 0:55 | Both | "Pledged. And the PM's number just moved." | Feed: Pledged. Admin: $4,200 to $4,205 |
| 1:05 | Admin | "The PM ships it. I won't touch the left screen." | Click **Ship Feature**, hands off the left |
| 1:10 | Feed | "Stripe made an off-session charge, the webhook fired, and it unlocked live." | Unlocked appears. Flip the toggle ON |
| 1:20 | Stripe | "Four primitives: Setup Mode, saved payment methods, off-session intents, webhooks." | Show the $0 SetupIntent and the $5 PaymentIntent |
| 1:30 | Admin | Close. | Point at the activity log |

Extra proof if asked or if time allows:
- **30-day rule:** pledge, then click **Simulate 30-day expiry** on `/admin`. The pledge expires and the card is detached.
- **Declined card:** pledge with `4000 0000 0000 0341`, then Ship. The feature stays locked and a Payment Link appears.
- Reset Demo again before walking off.

## Bonus: Autopilot (threshold build)

Admin shows an **Autopilot** card for "Dark Mode for the Feed", sitting at $2,495 of $2,500.

1. On `/app`, click **Dark Mode: Pre-order ($5)**, pay with 4242 4242 4242 4242. Total hits $2,500.
2. Admin animates: Sandbox spawned, Agent implements, Tests pass, PR opened, PR merged (about 20 s).
3. Say: "A sandbox spawns, an agent builds it, tests it and opens a PR." (The sandbox is narrated; the PR is real when `GITHUB_TOKEN` is set.)
4. Click **Go Live**. The feed switches to the dark v2 theme live, and pledgers are charged.
5. **Reset demo** to run it again.

Setup for real PRs: add `GITHUB_TOKEN` (fine-grained PAT with Contents + Pull requests read/write on the repo) to Vercel production env. Without it the PR number is simulated.
