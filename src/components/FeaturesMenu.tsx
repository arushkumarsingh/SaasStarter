"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Hourglass, Lock, Moon, Sparkles, ThumbsUp, TriangleAlert } from "lucide-react";
import { MiniOrb } from "@/components/MiniOrb";
import type { Feature, Pledge } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { fmt, type Dict, type LocaleInfo } from "@/lib/i18n";

const BUILD_LABEL: Record<string, string> = {
  spawning: "Spawning sandbox…", coding: "Agent is building…", testing: "Running tests…", pr_open: "PR open…", merged: "Built, awaiting release",
};

/** Top-right "Features" dropdown: upvote any feature, pre-order it, and (once unlocked) use it. */
export function FeaturesMenu({
  features, pledges, loc, t, upvoted, onUpvote, onPledge, filterOn, onToggleFilter, pledgeOf,
}: {
  features: Feature[];
  pledges: Pledge[];
  loc: LocaleInfo;
  t: Dict;
  upvoted: Set<string>;
  onUpvote: (id: string) => void;
  onPledge: (f: Feature) => void;
  filterOn: boolean;
  onToggleFilter: () => void;
  pledgeOf: (pledges: Pledge[], featureId: string) => Pledge | undefined;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const price = formatMoney(loc.price, loc.currency, loc.tag);
  const sorted = [...features].sort((a, b) => b.upvotes - a.upvotes);
  const title = (f: Feature) => (f.id === "ai_slop_filter" ? t.filterTitle : f.id === "bs_translator" ? t.translatorTitle : f.title);

  function action(f: Feature) {
    const p = pledgeOf(pledges, f.id);
    const chip = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold";
    if (f.id === "dark_mode" && f.status === "shipped") return <span className={`${chip} bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200`}><CheckCircle2 size={13} /> Live</span>;
    if (p?.status === "charged") {
      if (f.id === "ai_slop_filter") {
        return (
          <button onClick={onToggleFilter} role="switch" aria-checked={filterOn} className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
            <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300 ${filterOn ? "bg-emerald-500" : "bg-gray-300"}`}>
              <span className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${filterOn ? "translate-x-[18px]" : "translate-x-0.5"}`} />
            </span>
            {filterOn ? t.on : t.off}
          </button>
        );
      }
      return <span className={`${chip} bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200`}><CheckCircle2 size={13} /> {t.unlocked.split(":").pop()?.trim() ?? "Unlocked"}</span>;
    }
    if (p?.status === "pledged") {
      const building = f.build_status !== "idle";
      return (
        <span className={`${chip} bg-amber-50 text-amber-800 ring-1 ring-amber-200`}>
          {building ? <MiniOrb size={18} /> : <Hourglass size={13} className="animate-pulse" />}
          {building ? BUILD_LABEL[f.build_status] : `Pledged (${formatMoney(p.charge_amount ?? p.amount_cents, p.currency, loc.tag)})`}
        </span>
      );
    }
    if (p?.status === "failed") return <a href={p.recovery_url ?? "#"} className={`${chip} bg-red-50 text-red-700 ring-1 ring-red-200`}><TriangleAlert size={13} /> Payment failed: retry</a>;
    if (f.status === "shipped") return <span className={`${chip} bg-gray-100 text-gray-500`}><Lock size={12} /> Closed</span>;
    return (
      <button onClick={() => { setOpen(false); onPledge(f); }} className={`${chip} bg-gray-900 text-white hover:bg-black`}>
        <Lock size={12} /> Pre-order ({price})
      </button>
    );
  }

  return (
    <div ref={ref} className="relative ml-2">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-800 hover:bg-gray-50"
      >
        <Sparkles size={15} className="text-[#0a66c2]" /> <span className="hidden sm:inline">Features</span>
        <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" className="slide-in absolute right-0 top-11 z-50 w-[480px] max-w-[92vw] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Roadmap · upvote and pre-order</span>
            <span className="text-[11px] text-gray-400">{t.crossBorder ? fmt(t.crossBorder, { currency: loc.currency.toUpperCase() }) : ""}</span>
          </div>
          <ul className="max-h-[70vh] divide-y divide-gray-100 overflow-y-auto">
            {sorted.map((f) => {
              const up = upvoted.has(f.id);
              return (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <button
                    onClick={() => onUpvote(f.id)}
                    aria-pressed={up}
                    aria-label={`Upvote ${title(f)}`}
                    className={`flex w-12 shrink-0 flex-col items-center rounded-lg border py-1.5 text-xs font-semibold transition ${up ? "border-[#0a66c2] bg-sky-50 text-[#0a66c2]" : "border-gray-300 text-gray-600 hover:bg-gray-50"}`}
                  >
                    <ThumbsUp size={14} className={up ? "fill-[#0a66c2]" : ""} />
                    <span className="tabular-nums">{f.upvotes.toLocaleString()}</span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">{f.id === "dark_mode" && <Moon size={13} />} <span className="truncate">{title(f)}</span></div>
                    <div className="truncate text-xs text-gray-500">{f.id === "ai_slop_filter" ? t.filterDesc : f.id === "bs_translator" ? t.translatorDesc : f.description}</div>
                  </div>
                  <div className="shrink-0">{action(f)}</div>
                </li>
              );
            })}
            {sorted.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">Loading…</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
