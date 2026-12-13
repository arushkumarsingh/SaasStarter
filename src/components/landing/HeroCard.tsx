"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Hourglass, Lock } from "lucide-react";

const STEPS = [
  { who: "The user", label: "Pre-order the feature" },
  { who: "Stripe Setup Mode", label: "Card saved, $0.00 charged" },
  { who: "The PM ships it", label: "Off-session charge, live unlock" },
] as const;

/** A tiny looping preview of the product: locked → pledged → unlocked, with the PM's revenue ticking. */
export function HeroCard() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2800);
    return () => clearInterval(id);
  }, []);

  const revenue = step === 0 ? 4200 : 4205;

  return (
    <div className="drift w-full max-w-[430px] rounded-3xl border border-white/60 bg-white/70 p-4 shadow-[0_30px_80px_-20px_rgba(20,40,90,0.45)] backdrop-blur-xl">
      <div className="flex items-center justify-between px-1 pb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
        <span>{STEPS[step].who}</span>
        <span className="flex gap-1.5">
          {STEPS.map((_, i) => (
            <button key={i} onClick={() => setStep(i)} aria-label={`Step ${i + 1}`} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-slate-800" : "w-1.5 bg-slate-300"}`} />
          ))}
        </span>
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Feed controls</div>
        <div key={step} className="pop">
          {step === 0 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"><Lock size={15} /> AI-Slop Filter: Pre-order ($5)</span>
          )}
          {step === 1 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200"><Hourglass size={15} className="animate-pulse" /> Pledged ($5): Waiting for Ship</span>
          )}
          {step === 2 && (
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"><CheckCircle2 size={16} /> AI-Slop Filter: Unlocked!</span>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          {step === 0 && "$0.00 today. Charged only if it ships within 30 days."}
          {step === 1 && "Card saved with Stripe. Nothing charged yet."}
          {step === 2 && "Charged $5.00 off-session. Unlocked with no refresh."}
        </p>
      </div>

      <div className="mt-3 rounded-2xl bg-[#101a3a] p-4 text-white">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-wider text-white/50">
          <span>PM dashboard · committed revenue</span>
          <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-emerald-300">live</span>
        </div>
        <div className="mt-1 flex items-end justify-between">
          <div key={revenue} className="flash rounded px-1 font-display text-4xl tabular-nums">${revenue.toLocaleString("en-US")}</div>
          <div className="text-right text-xs text-white/50">64 upvotes<br />$5 per pledge</div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-emerald-300 transition-all duration-700" style={{ width: `${(step + 1) * 33.3}%` }} /></div>
      </div>
    </div>
  );
}
