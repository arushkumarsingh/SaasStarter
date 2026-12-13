import {
  siClaude, siGithub, siLucide, siNextdotjs, siReact, siShadcnui, siStripe, siSupabase, siTailwindcss, siTypescript, siVercel,
  type SimpleIcon,
} from "simple-icons";

type Item = { name: string; role: string; icon?: SimpleIcon; color?: string; letter?: string; bg?: string };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "Money, data and workflows",
    items: [
      { name: "Stripe", role: "Setup Mode, off-session charges, webhooks", icon: siStripe },
      { name: "Supabase", role: "Postgres and Realtime", icon: siSupabase },
      { name: "Inngest", role: "Durable ship and autopilot workflows", letter: "In", bg: "#111827" },
    ],
  },
  {
    title: "Build and ship",
    items: [
      { name: "Claude Code", role: "Built the app end to end", icon: siClaude },
      { name: "GitHub", role: "Repo and agent-opened PRs", icon: siGithub },
      { name: "Vercel", role: "Hosting and deploys", icon: siVercel },
      { name: "Playwright", role: "Browser tests on production", letter: "Pw", bg: "#2EAD33" },
    ],
  },
  {
    title: "Front end",
    items: [
      { name: "Next.js 16", role: "App Router", icon: siNextdotjs },
      { name: "React 19", role: "UI", icon: siReact },
      { name: "TypeScript", role: "End to end types", icon: siTypescript },
      { name: "Tailwind CSS v4", role: "Styling", icon: siTailwindcss },
      { name: "shadcn/ui", role: "Admin components", icon: siShadcnui },
      { name: "21st.dev", role: "Table component template", letter: "21", bg: "#0f1b3d" },
      { name: "lucide-react", role: "Icons", icon: siLucide },
    ],
  },
];

function Logo({ item }: { item: Item }) {
  if (item.icon) {
    const fill = item.icon.hex === "000000" || item.icon.hex === "181717" ? "#111827" : `#${item.icon.hex}`;
    return (
      <svg viewBox="0 0 24 24" className="size-6" fill={fill} aria-hidden><path d={item.icon.path} /></svg>
    );
  }
  return <span className="flex size-7 items-center justify-center rounded-md text-[11px] font-bold text-white" style={{ background: item.bg }}>{item.letter}</span>;
}

export function BuiltWith() {
  return (
    <div className="relative mx-auto w-full max-w-6xl px-6 pb-12">
      <div className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-sky-200/70">Built with</div>
      <h3 className="font-display text-3xl text-white md:text-4xl">The stack behind it.</h3>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {GROUPS.map((g) => (
          <div key={g.title} className={g.items.length > 4 ? "lg:col-span-1" : ""}>
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">{g.title}</div>
            <ul className="space-y-2">
              {g.items.map((it) => (
                <li key={it.name} className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5 pr-4 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/[0.12]">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm"><Logo item={it} /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">{it.name}</span>
                    <span className="block truncate text-xs text-white/55">{it.role}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
