"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowDownWideNarrow, CalendarClock, CheckCircle2, DollarSign, FastForward, Loader2, RotateCcw, Rocket, ThumbsUp, Users, Zap,
} from "lucide-react";
import { useLiveData } from "@/hooks/useLiveData";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { useNow } from "@/hooks/useNow";
import { formatUsd, type ActivityEntry, type Feature, type Pledge } from "@/lib/types";

type SortKey = "upvotes" | "revenue";
const ROW_H = 96;
const ROW_GAP = 10;

export default function AdminPage() {
  const { features, pledges, activity, loaded, realtime } = useLiveData(["features", "pledges", "activity_log"]);
  const [sort, setSort] = useState<SortKey>("upvotes");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Stable alphabetical order for rendering; visual order is applied via translateY so rows glide when re-sorted.
  const stable = useMemo(() => [...features].sort((a, b) => a.id.localeCompare(b.id)), [features]);
  const rank = useMemo(() => {
    const sorted = [...features].sort((a, b) =>
      sort === "upvotes" ? b.upvotes - a.upvotes : b.committed_cents - a.committed_cents,
    );
    return new Map(sorted.map((f, i) => [f.id, i]));
  }, [features, sort]);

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
    <div className="min-h-screen bg-[#0b1020] text-slate-100">
      <header className="border-b border-white/10 bg-[#0e1430]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600"><Zap size={18} /></div>
            <div>
              <div className="text-base font-semibold leading-tight">SaasStarter</div>
              <div className="text-xs text-slate-400">PM Dashboard · Roadmap by real dollars</div>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 text-sm"><Link href="/" className="rounded-md px-2.5 py-1.5 text-slate-300 hover:bg-white/5 hover:text-white">Home</Link><Link href="/app" className="rounded-md px-2.5 py-1.5 text-slate-300 hover:bg-white/5 hover:text-white">App</Link></div>
          <div className="flex rounded-lg bg-white/5 p-1 text-sm ring-1 ring-white/10" role="tablist">
            <button
              onClick={() => setSort("upvotes")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${sort === "upvotes" ? "bg-white text-slate-900" : "text-slate-300 hover:text-white"}`}
            >
              <ThumbsUp size={14} /> Sort by Upvotes
            </button>
            <button
              onClick={() => setSort("revenue")}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${sort === "revenue" ? "bg-emerald-400 text-slate-900" : "text-slate-300 hover:text-white"}`}
            >
              <DollarSign size={14} /> Sort by Committed Revenue ($)
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-6 py-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Committed revenue" value={formatUsd(animatedTotal)} accent="text-emerald-300" icon={<DollarSign size={16} />} />
          <Stat label="Free upvotes" value={totalUpvotes.toLocaleString()} accent="text-slate-300" icon={<ThumbsUp size={16} />} />
          <Stat label="Live pledgers (this demo)" value={String(pledges.filter((p) => p.status === "pledged").length)} accent="text-amber-300" icon={<Users size={16} />} />
          <Stat label="Collected on ship" value={formatUsd(charged)} accent="text-violet-300" icon={<CheckCircle2 size={16} />} />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5"><ArrowDownWideNarrow size={14} /> {sort === "upvotes" ? "Ranked by free upvotes (what users say)" : "Ranked by committed dollars (what users pay)"}</div>
          <div>Realtime: <span className={realtime === "live" ? "text-emerald-400" : "text-amber-400"}>{realtime}</span></div>
        </div>

        {error && <div className="rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-300 ring-1 ring-red-500/30">{error}</div>}

        <div className="relative" style={{ height: loaded ? features.length * (ROW_H + ROW_GAP) : 6 * (ROW_H + ROW_GAP) }}>
          {!loaded &&
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="absolute inset-x-0 animate-pulse rounded-xl bg-white/5" style={{ top: i * (ROW_H + ROW_GAP), height: ROW_H }} />
            ))}
          {stable.map((f) => (
            <FeatureRow
              key={f.id}
              feature={f}
              index={rank.get(f.id) ?? 0}
              pledges={pledges.filter((p) => p.feature_id === f.id)}
              busy={busy === `ship-${f.id}`}
              onShip={() => call("/api/ship", { featureId: f.id }, `ship-${f.id}`)}
            />
          ))}
        </div>

        <ActivityLog entries={activity} />
      </main>

      <footer className="mx-auto flex max-w-6xl justify-end gap-2 px-6 pb-6">
        <button
          onClick={() => call("/api/demo/expire", { featureId: "ai_slop_filter" }, "expire")}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-slate-500 hover:bg-white/5 hover:text-slate-300"
          title="Runs the same 30-day expiry the Inngest sleeper runs on day 30"
        >
          {busy === "expire" ? <Loader2 size={12} className="animate-spin" /> : <FastForward size={12} />} Simulate 30-day expiry
        </button>
        <button
          onClick={() => call("/api/demo/reset", {}, "reset")}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-slate-500 hover:bg-white/5 hover:text-slate-300"
        >
          {busy === "reset" ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />} Reset Demo
        </button>
      </footer>
    </div>
  );
}

function Stat({ label, value, accent, icon }: { label: string; value: string; accent: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/10">
      <div className="flex items-center gap-1.5 text-xs text-slate-400">{icon} {label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${accent}`}>{value}</div>
    </div>
  );
}

function FeatureRow({
  feature, index, pledges, busy, onShip,
}: {
  feature: Feature;
  index: number;
  pledges: Pledge[];
  busy: boolean;
  onShip: () => void;
}) {
  const cents = useAnimatedNumber(feature.committed_cents);
  const now = useNow();
  const daysLeft = now === null ? 30 : Math.max(0, Math.ceil((new Date(feature.expires_at).getTime() - now) / 86_400_000));
  const shipped = feature.status === "shipped";
  const live = pledges.filter((p) => p.status === "pledged").length;
  const paid = pledges.filter((p) => p.status === "charged").length;
  const failed = pledges.filter((p) => p.status === "failed").length;
  const isHero = feature.id === "ai_slop_filter";
  const active = pledges.filter((p) => p.status !== "expired");
  const currencies = [...new Set(active.map((p) => p.currency.toUpperCase()))];

  return (
    <div
      className={`absolute inset-x-0 flex items-center gap-4 rounded-xl px-5 ring-1 transition-[transform,background-color] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] ${
        isHero ? "bg-indigo-500/[0.08] ring-indigo-400/30" : "bg-white/[0.03] ring-white/10"
      }`}
      style={{ height: ROW_H, transform: `translateY(${index * (ROW_H + ROW_GAP)}px)` }}
    >
      <div className="w-7 text-center text-lg font-semibold tabular-nums text-slate-500">#{index + 1}</div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div className="truncate font-semibold">{feature.title}</div>
          {shipped ? (
            <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">SHIPPED</span>
          ) : (
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-slate-300">OPEN</span>
          )}
        </div>
        <div className="mt-0.5 truncate text-xs text-slate-400">{feature.description}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
          {!shipped && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-400/10 px-1.5 py-0.5 font-medium text-amber-300">
              <CalendarClock size={11} /> 30-Day Expiry · {daysLeft}d left
            </span>
          )}
          {live > 0 && <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-amber-200">{live} card{live > 1 ? "s" : ""} saved, $0 charged</span>}
          {active.length > 0 && currencies.some((c) => c !== "USD") && (
            <span className="rounded bg-sky-400/10 px-1.5 py-0.5 text-sky-300">🌍 cross-border: {currencies.join(", ")}</span>
          )}
          {paid > 0 && <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-emerald-300">{paid} charged off-session</span>}
          {failed > 0 && <span className="rounded bg-red-400/10 px-1.5 py-0.5 text-red-300">{failed} declined: Payment Link sent</span>}
        </div>
      </div>

      <div className="w-24 text-right">
        <div className="text-lg font-semibold tabular-nums text-slate-300">{feature.upvotes.toLocaleString()}</div>
        <div className="text-[11px] text-slate-500">upvotes</div>
      </div>

      <div className="w-32 text-right">
        <div key={feature.committed_cents} className="flash rounded px-1 text-xl font-bold tabular-nums text-emerald-300">{formatUsd(cents)}</div>
        <div className="text-[11px] text-slate-500">committed</div>
      </div>

      <div className="w-64 shrink-0 text-right">
        <button
          onClick={onShip}
          disabled={shipped || busy}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition ${
            shipped
              ? "cursor-default bg-emerald-400/10 text-emerald-300"
              : "bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-lg shadow-indigo-900/40 hover:brightness-110 disabled:opacity-60"
          }`}
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : shipped ? <CheckCircle2 size={15} /> : <Rocket size={15} />}
          {shipped ? "Shipped" : busy ? "Charging…" : "Ship Feature (Charge Pledgers)"}
        </button>
      </div>
    </div>
  );
}

const KIND_STYLE: Record<string, string> = {
  setup: "text-sky-300",
  pledge: "text-amber-300",
  ship: "text-violet-300",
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
    <div className="rounded-xl bg-black/40 ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
          Live Activity Log
        </div>
        <div className="text-[11px] text-slate-500">Stripe · Webhooks · Inngest</div>
      </div>
      <ul className="max-h-72 overflow-y-auto px-4 py-2 font-mono text-[12.5px] leading-relaxed">
        {entries.length === 0 && <li className="py-2 text-slate-500">Waiting for events…</li>}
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
