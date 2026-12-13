"use client";

import { Bot, Box, Check, FlaskConical, GitMerge, GitPullRequest, Loader2, Rocket, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatUsd, type BuildStatus, type Feature } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "spawning", label: "Sandbox spawned", sub: "isolated VM, repo cloned", icon: Box },
  { key: "coding", label: "Agent implements", sub: "reads spec, writes code", icon: Bot },
  { key: "testing", label: "Tests pass", sub: "unit + e2e in sandbox", icon: FlaskConical },
  { key: "pr_open", label: "PR opened", sub: "on GitHub", icon: GitPullRequest },
  { key: "merged", label: "PR merged", sub: "ready to ship", icon: GitMerge },
] as const;

const ORDER: BuildStatus[] = ["idle", "spawning", "coding", "testing", "pr_open", "merged", "live"];

export function AutopilotCard({ feature, busy, onGoLive }: { feature: Feature; busy: boolean; onGoLive: () => void }) {
  const threshold = feature.threshold_cents ?? 0;
  const pct = threshold ? Math.min(100, (feature.committed_cents / threshold) * 100) : 0;
  const cur = ORDER.indexOf(feature.build_status); // 0 idle … 6 live
  const idle = feature.build_status === "idle";
  const merged = feature.build_status === "merged";
  const live = feature.build_status === "live";
  const remaining = Math.max(0, threshold - feature.committed_cents);

  return (
    <Card className={cn("gap-5 rounded-xl p-5 shadow-sm", !idle && !live && "border-indigo-400/40", merged && "border-emerald-400/50")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-indigo-300"><Target size={13} /> Autopilot</div>
          <h2 className="mt-1 truncate text-lg font-semibold">{feature.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {idle && `At ${formatUsd(threshold)} committed, an agent spawns a sandbox, builds it, tests it and opens a PR.`}
            {!idle && !merged && !live && "Threshold reached. The agent is working in an isolated sandbox."}
            {merged && "The agent's PR is merged. Go live to show v2 to users and charge pledgers."}
            {live && "Live. Users now see v2 and pledgers were charged."}
          </p>
        </div>

        {merged && (
          <Button onClick={onGoLive} disabled={busy} size="lg" className="bg-emerald-400 text-slate-950 shadow-[0_0_30px_-4px_rgba(52,211,153,0.7)] hover:bg-emerald-300">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <Rocket size={16} />} Go Live
          </Button>
        )}
        {live && <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1.5 text-sm font-semibold text-emerald-300"><Check size={14} /> Live</span>}
      </div>

      {idle ? (
        <div>
          <div className="mb-2 flex items-baseline justify-between text-sm">
            <span className="tabular-nums"><span className="font-semibold text-emerald-300">{formatUsd(feature.committed_cents)}</span> <span className="text-muted-foreground">of {formatUsd(threshold)}</span></span>
            <span className="text-muted-foreground">{remaining > 0 ? `${formatUsd(remaining)} to go` : "ready"}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-emerald-300 transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : (
        <>
          <ol className="grid gap-3 sm:grid-cols-5">
            {STEPS.map((s, i) => {
              const stepIdx = i + 1; // spawning = 1
              const done = cur > stepIdx || (stepIdx === 5 && cur >= 5);
              const active = cur === stepIdx && !done;
              const Icon = s.icon;
              return (
                <li key={s.key} className={cn("relative rounded-lg border p-3 transition-all duration-500", done ? "border-emerald-400/30 bg-emerald-400/[0.06]" : active ? "border-indigo-400/60 bg-indigo-400/10 shadow-[0_0_24px_-6px_rgba(129,140,248,0.8)]" : "border-border opacity-50")}>
                  <div className="flex items-center justify-between">
                    <span className={cn("flex size-8 items-center justify-center rounded-md", done ? "bg-emerald-400/20 text-emerald-300" : active ? "bg-indigo-400/20 text-indigo-200" : "bg-muted text-muted-foreground")}>
                      {done ? <Check size={16} /> : <Icon size={16} className={active ? "animate-pulse" : ""} />}
                    </span>
                    {active && <Loader2 size={14} className="animate-spin text-indigo-300" />}
                  </div>
                  <div className="mt-2 text-sm font-medium">{s.label}</div>
                  <div className="text-[11px] text-muted-foreground">{s.sub}</div>
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted px-3 py-2 font-mono text-xs text-muted-foreground">
            {feature.sandbox_id && <span>sandbox <span className="text-foreground">{feature.sandbox_id}</span></span>}
            {feature.pr_number && (
              <a href={feature.pr_url ?? "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-indigo-300 hover:underline">
                <GitPullRequest size={13} /> #{feature.pr_number} {feature.pr_title}
              </a>
            )}
            {!feature.pr_number && <span className="animate-pulse">working…</span>}
          </div>
        </>
      )}
    </Card>
  );
}
