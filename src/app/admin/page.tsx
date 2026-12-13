"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, DollarSign, FastForward, Loader2, RotateCcw, ThumbsUp, Users } from "lucide-react";
import { Mark } from "@/components/Mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AutopilotCard } from "@/components/admin/AutopilotCard";
import { FeatureTable, type SortKey } from "@/components/admin/FeatureTable";
import { useLiveData } from "@/hooks/useLiveData";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { formatUsd, type ActivityEntry } from "@/lib/types";

export default function AdminPage() {
  const { features, pledges, activity, loaded, realtime } = useLiveData(["features", "pledges", "activity_log"]);
  const [sort, setSort] = useState<SortKey>("upvotes");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const totalCommitted = features.reduce((s, f) => s + f.committed_cents, 0);
  const totalUpvotes = features.reduce((s, f) => s + f.upvotes, 0);
  const charged = pledges.filter((p) => p.status === "charged").reduce((s, p) => s + p.amount_cents, 0);
  const animatedTotal = useAnimatedNumber(totalCommitted);

  async function call(path: string, body: object, key: string) {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="admin-cream min-h-screen bg-[linear-gradient(180deg,#fbe9d6_0%,#faf3e8_360px)] text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-[#faf3e8]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-6">
          <div className="flex items-center gap-2.5">
            <Mark className="size-7 text-[#0f1b3d]" />
            <span className="font-display text-2xl leading-none">SaasStarter</span>
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">Admin</span>
          </div>
          <nav className="ml-auto flex items-center gap-1 text-sm">
            <Button variant="ghost" size="sm" asChild><Link href="/">Home</Link></Button>
            <Button variant="ghost" size="sm" asChild><Link href="/app">App</Link></Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl leading-none tracking-tight">Roadmap by real dollars</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {sort === "upvotes" ? "Ranked by free upvotes: what users say." : "Ranked by committed dollars: what users pay."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={`size-1.5 rounded-full ${realtime === "live" ? "bg-emerald-400" : "bg-amber-400"}`} /> Realtime {realtime}
            </span>
            <div className="flex rounded-lg border border-border bg-card p-0.5" role="tablist">
              <Button size="sm" variant={sort === "upvotes" ? "secondary" : "ghost"} onClick={() => setSort("upvotes")}><ThumbsUp size={14} /> Upvotes</Button>
              <Button size="sm" variant={sort === "revenue" ? "secondary" : "ghost"} onClick={() => setSort("revenue")} className={sort === "revenue" ? "text-emerald-700" : ""}><DollarSign size={14} /> Committed revenue</Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Committed revenue" value={formatUsd(animatedTotal)} accent="text-emerald-700" icon={<DollarSign size={15} />} />
          <Stat label="Free upvotes" value={totalUpvotes.toLocaleString()} icon={<ThumbsUp size={15} />} />
          <Stat label="Live pledgers" value={String(pledges.filter((p) => p.status === "pledged").length)} accent="text-amber-700" icon={<Users size={15} />} />
          <Stat label="Collected on ship" value={formatUsd(charged)} accent="text-amber-700" icon={<CheckCircle2 size={15} />} />
        </div>

        {error && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-700">{error}</div>}

        {features.filter((f) => f.threshold_cents).map((f) => (
          <AutopilotCard key={f.id} feature={f} busy={busy === `golive-${f.id}`} onGoLive={() => call("/api/golive", { featureId: f.id }, `golive-${f.id}`)} />
        ))}

        <FeatureTable
          features={features}
          pledges={pledges}
          sort={sort}
          loaded={loaded}
          busyKey={busy}
          onShip={(id) => call("/api/ship", { featureId: id }, `ship-${id}`)}
        />

        <ActivityLog entries={activity} />

        <div className="flex justify-end gap-1 pb-4">
          <Button variant="ghost" size="sm" className="text-muted-foreground" title="Runs the same 30-day expiry the Inngest sleeper runs on day 30" onClick={() => call("/api/demo/expire", { featureId: "ai_slop_filter" }, "expire")}>
            {busy === "expire" ? <Loader2 size={13} className="animate-spin" /> : <FastForward size={13} />} Simulate 30-day expiry
          </Button>
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => call("/api/demo/reset", {}, "reset")}>
            {busy === "reset" ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />} Reset demo
          </Button>
        </div>
      </main>
    </div>
  );
}

function Stat({ label, value, accent = "text-foreground", icon }: { label: string; value: string; accent?: string; icon: React.ReactNode }) {
  return (
    <Card className="gap-2 rounded-xl px-5 py-4 shadow-sm">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">{icon} {label}</div>
      <div className={`text-2xl font-semibold tabular-nums tracking-tight ${accent}`}>{value}</div>
    </Card>
  );
}

const KIND_STYLE: Record<string, string> = {
  setup: "text-sky-300",
  build: "text-sky-300",
  pledge: "text-amber-300",
  ship: "text-amber-300",
  charge: "text-emerald-300",
  failed: "text-red-300",
  expired: "text-orange-300",
  reset: "text-slate-400",
  info: "text-slate-400",
};

function linkify(text: string) {
  const parts = text.split(/(https:\/\/\S+)/g);
  return parts.map((p, i) =>
    p.startsWith("https://") ? (
      <a key={i} href={p} target="_blank" rel="noreferrer" className="underline decoration-dotted hover:text-white">{p}</a>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

function ActivityLog({ entries }: { entries: ActivityEntry[] }) {
  return (
    <div className="rounded-xl border border-[#0f1b3d] bg-[#0f1b3d] text-white shadow-sm">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
          Live Activity Log
        </div>
        <div className="text-[11px] text-white/50">Stripe · Webhooks · Inngest</div>
      </div>
      <ul className="max-h-72 overflow-y-auto px-4 py-2 font-mono text-[12.5px] leading-relaxed">
        {entries.length === 0 && <li className="py-2 text-white/50">Waiting for events…</li>}
        {entries.map((e) => (
          <li key={e.id} className="slide-in flex gap-3 py-0.5">
            <span className="shrink-0 text-slate-600">{new Date(e.created_at).toLocaleTimeString("en-US", { hour12: false })}</span>
            <span className={`w-16 shrink-0 uppercase ${KIND_STYLE[e.kind] ?? "text-slate-400"}`}>{e.kind}</span>
            <span className="min-w-0 break-words text-slate-200">{linkify(e.message)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
