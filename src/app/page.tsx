import Link from "next/link";
import { ArrowRight, CalendarClock, Globe, Rocket, ShieldCheck, Wallet } from "lucide-react";
import { Mark } from "@/components/Mark";
import { HeroCard } from "@/components/landing/HeroCard";

const REPO = "https://github.com/arushkumarsingh/SaasStarter";

const STEPS = [
  { icon: Wallet, n: "01", title: "Pledge", text: "Users pre-order a locked feature with Stripe Checkout in Setup Mode. The card is saved and $0.00 is charged today." },
  { icon: Globe, n: "02", title: "See real demand", text: "Rank your roadmap by committed dollars instead of free upvotes. Pledges arrive from any country, in 10 languages and 7 currencies." },
  { icon: Rocket, n: "03", title: "Ship and collect", text: "One click fires off-session PaymentIntents. A signed webhook unlocks the feature for every pledger, live, with no refresh." },
  { icon: CalendarClock, n: "04", title: "30-day trust rule", text: "If you don't ship in 30 days, the pledge expires and the saved card is detached from Stripe. It can never be charged." },
];

const BUILT_WITH = [
  "Stripe", "Supabase", "Inngest", "Vercel", "GitHub", "Claude Code", "Next.js 16", "React 19", "TypeScript",
  "Tailwind CSS v4", "shadcn/ui", "21st.dev", "lucide-react", "Playwright",
];

const STATS = [
  { v: "$0", l: "charged until you ship" },
  { v: "30 days", l: "hard expiry, enforced" },
  { v: "10 · 7", l: "languages · currencies" },
  { v: "4", l: "Stripe primitives" },
];

export default function Landing() {
  return (
    <div className="snap-y snap-proximity overflow-x-hidden bg-[#0f1b3d] text-slate-900">
      {/* ───────── Slide 1: dawn ───────── */}
      <section id="top" className="relative flex min-h-[100svh] snap-start flex-col overflow-hidden bg-gradient-to-b from-[#bcd3f2] via-[#e3ebf7] to-[#f7e6d6]">
        <div className="pointer-events-none absolute left-1/2 top-[38%] h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,214,170,0.75),rgba(255,214,170,0)_65%)]" />

        <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center gap-6 px-6 py-5">
          <Link href="/" className="flex items-center gap-2 text-slate-900">
            <Mark className="h-7 w-7" />
            <span className="font-display text-2xl leading-none">SaasStarter</span>
          </Link>
          <nav className="ml-6 hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex">
            <a href="#how" className="hover:text-slate-950">How it works</a>
            <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-slate-950">GitHub</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/admin" target="_blank" rel="noopener" className="rounded-full border border-slate-900/20 bg-white/50 px-4 py-2 text-sm font-semibold text-slate-900 backdrop-blur transition hover:bg-white">Admin</Link>
            <Link href="/app" target="_blank" rel="noopener" className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-slate-900/20 transition hover:bg-black">App</Link>
          </div>
        </header>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 pb-44 pt-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-white/80 backdrop-blur">
              <ShieldCheck size={14} className="text-emerald-600" /> Built on Stripe · Setup Mode, off-session payments, webhooks
            </div>
            <h1 className="font-display text-[clamp(3rem,7.4vw,6.2rem)] leading-[0.95] tracking-tight text-slate-950">
              Roadmaps that<br />people <em className="text-[#2f5fd0]">pay</em> for.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-700">
              Upvotes are free, so they lie. SaasStarter turns your roadmap into pre-orders: users pledge with a saved card, $0 today, and are charged automatically the moment you ship.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/app" target="_blank" rel="noopener" className="group inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3.5 text-base font-semibold text-white shadow-xl shadow-slate-900/25 transition hover:bg-black">
                Open the app <ArrowRight size={18} className="transition group-hover:translate-x-0.5" />
              </Link>
              <Link href="/admin" target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full border border-slate-900/20 bg-white/60 px-6 py-3.5 text-base font-semibold text-slate-900 backdrop-blur transition hover:bg-white">
                PM dashboard
              </Link>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end"><HeroCard /></div>
        </div>

        {/* Ridges */}
        <svg viewBox="0 0 1440 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-[34vh] min-h-[220px] w-full" aria-hidden>
          <path d="M0 220 L120 170 L240 210 L380 140 L520 200 L660 120 L800 190 L940 130 L1080 200 L1220 150 L1360 195 L1440 170 V400 H0Z" fill="#a8c0e2" opacity=".75" />
          <path d="M0 280 L160 230 L300 270 L460 200 L620 265 L780 215 L940 275 L1100 220 L1260 270 L1440 235 V400 H0Z" fill="#6f8fc4" />
          <path d="M0 340 L180 300 L340 335 L520 285 L700 330 L880 295 L1060 340 L1240 300 L1440 330 V400 H0Z" fill="#2c437f" />
        </svg>
      </section>

      {/* ───────── Slide 2: dusk ───────── */}
      <section id="how" className="relative flex min-h-[100svh] snap-start flex-col bg-gradient-to-b from-[#2c437f] via-[#18265a] to-[#0b1230] text-white">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {[[8, 12], [18, 30], [27, 8], [38, 22], [52, 10], [63, 26], [74, 14], [86, 32], [93, 9], [45, 38]].map(([x, y], i) => (
            <span key={i} className="twinkle absolute h-1 w-1 rounded-full bg-white" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.45}s` }} />
          ))}
        </div>

        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-20">
          <div className="max-w-2xl">
            <div className="mb-4 text-xs font-medium uppercase tracking-[0.2em] text-sky-200/70">How it works</div>
            <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[1] text-white">Skin in the game, from the first click to the last charge.</h2>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, n, title, text }) => (
              <div key={n} className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur transition hover:bg-white/[0.1]">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><Icon size={19} /></span>
                  <span className="font-display text-3xl text-white/30">{n}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.l}>
                <div className="font-display text-4xl text-white md:text-5xl">{s.v}</div>
                <div className="mt-1 text-sm text-white/55">{s.l}</div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/app" target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900 transition hover:bg-sky-100">Open the app <ArrowRight size={18} /></Link>
            <Link href="/admin" target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/10">Open admin</Link>
          </div>
        </div>

        {/* Built with */}
        <div className="relative mx-auto w-full max-w-6xl px-6 pb-10">
          <div className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-sky-200/70">Built with</div>
          <div className="flex flex-wrap gap-2">
            {BUILT_WITH.map((t) => (
              <span key={t} className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-sm font-medium text-white/85">{t}</span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <footer className="relative border-t border-white/10">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-6 text-sm text-white/60">
            <Link href="/" className="flex items-center gap-2 text-white"><Mark className="h-5 w-5" /><span className="font-display text-xl leading-none">SaasStarter</span></Link>
            <nav className="flex items-center gap-6">
              <Link href="/app" target="_blank" rel="noopener" className="hover:text-white">App</Link>
              <Link href="/admin" target="_blank" rel="noopener" className="hover:text-white">Admin</Link>
              <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-white">GitHub</a>
            </nav>
            <div className="ml-auto text-xs">Built for Stripe Make it Count · Test mode · © 2026 SaasStarter</div>
          </div>
        </footer>
      </section>
    </div>
  );
}
