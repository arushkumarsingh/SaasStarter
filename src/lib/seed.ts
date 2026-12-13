// Mirrors the seed rows in supabase/schema.sql — used by the demo reset.
export const SEED_FEATURES = [
  { id: "mind_blown_reaction", title: 'Add "Mind-Blown 🤯" Post Reaction', description: "A brand new emoji reaction for thought leadership posts.", upvotes: 2410, pledge_price_cents: 500, committed_cents: 0 },
  { id: "mini_games_leaderboard", title: "Daily Mini-Games Leaderboard", description: "Compete with your connections on daily word puzzles.", upvotes: 1890, pledge_price_cents: 500, committed_cents: 1000 },
  { id: "animated_banners", title: "Animated Profile Banner Themes", description: "Add glowing CSS gradients to your profile header.", upvotes: 1540, pledge_price_cents: 500, committed_cents: 500 },
  { id: "ai_slop_filter", title: "AI-Slop & Humblebrag Filter", description: 'Automatically hide AI-generated hustle-porn and "Agree? 👇" posts.', upvotes: 64, pledge_price_cents: 500, committed_cents: 420000 },
  { id: "bs_translator", title: "Corporate BS Translator", description: "1-click translate job descriptions and posts into plain English.", upvotes: 51, pledge_price_cents: 500, committed_cents: 315000 },
  { id: "ghost_job_detector", title: "Ghost Job Detector", description: "Flag listings reposted 3+ times in 60 days with zero recruiter activity.", upvotes: 43, pledge_price_cents: 500, committed_cents: 240000 },
] as const;
