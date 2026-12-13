"use client";

import { useState } from "react";
import { CalendarClock, CreditCard, Loader2, Lock, ShieldCheck, X } from "lucide-react";
import type { Feature } from "@/lib/types";
import { formatUsd } from "@/lib/types";

export function PledgeModal({ feature, onClose }: { feature: Feature; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const deadline = new Date(feature.expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const price = formatUsd(feature.pledge_price_cents);

  async function pledge() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pledge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ featureId: feature.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start Checkout");
      window.location.href = data.url;
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="pop w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pledge-title"
      >
        <div className="relative bg-gradient-to-br from-[#0a66c2] to-[#004182] px-6 pb-5 pt-6 text-white">
          <button onClick={onClose} className="absolute right-4 top-4 rounded-full p-1 text-white/80 hover:bg-white/10" aria-label="Close">
            <X size={18} />
          </button>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-medium">
            <Lock size={12} /> FeaturePledge pre-order
          </div>
          <h2 id="pledge-title" className="text-xl font-semibold leading-snug">{feature.title}</h2>
          <p className="mt-1 text-sm text-white/85">{feature.description}</p>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">Charged today</div>
              <div className="text-3xl font-bold text-gray-900">$0.00</div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wide text-gray-500">Only if it ships</div>
              <div className="text-xl font-semibold text-gray-900">{price}</div>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-gray-700">
            <li className="flex gap-2.5">
              <CreditCard size={18} className="mt-0.5 shrink-0 text-[#0a66c2]" />
              <span>Stripe saves your card in <b>Setup Mode</b>. Nothing is charged now.</span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>You&apos;re charged {price} automatically the moment the team ships it, and it unlocks right away.</span>
            </li>
            <li className="flex gap-2.5">
              <CalendarClock size={18} className="mt-0.5 shrink-0 text-amber-600" />
              <span>
                <b>Auto-expires {deadline}.</b> If it doesn&apos;t ship within 30 days, the pledge is cancelled and your card is removed. You&apos;re never charged.
              </span>
            </li>
          </ul>

          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          <button
            onClick={pledge}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0a66c2] py-3 text-base font-semibold text-white transition hover:bg-[#004182] disabled:opacity-70"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
            {loading ? "Opening Stripe Checkout…" : `Pledge ${price} via Stripe`}
          </button>
          <p className="text-center text-xs text-gray-400">Test mode: use card 4242 4242 4242 4242, any future date, any CVC.</p>
        </div>
      </div>
    </div>
  );
}
