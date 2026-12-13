"use client";

import { useEffect, useState } from "react";
import { CalendarClock, CreditCard, Lock, ShieldCheck, X, Zap } from "lucide-react";
import { MiniOrb } from "@/components/MiniOrb";
import type { Feature } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { fmt, type Dict, type LocaleInfo } from "@/lib/i18n";

export function PledgeModal({ feature, loc, t, onClose, onPledged }: { feature: Feature; loc: LocaleInfo; t: Dict; onClose: () => void; onPledged: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Card saved by an earlier Checkout → this pledge is one click.
  const [card, setCard] = useState<{ brand: string; last4: string } | null>(null);
  const [useSaved, setUseSaved] = useState(true);
  useEffect(() => {
    fetch("/api/card", { cache: "no-store" }).then((r) => r.json()).then((d) => setCard(d.card ?? null)).catch(() => {});
  }, []);
  const deadline = new Date(feature.expires_at).toLocaleDateString(loc.tag, { month: "short", day: "numeric", year: "numeric" });
  const price = formatMoney(loc.price, loc.currency, loc.tag);
  const zero = formatMoney(0, loc.currency, loc.tag);
  const isTranslator = feature.id === "bs_translator";
  const title = feature.id === "ai_slop_filter" ? t.filterTitle : isTranslator ? t.translatorTitle : feature.title;
  const desc = feature.id === "ai_slop_filter" ? t.filterDesc : isTranslator ? t.translatorDesc : feature.description;

  async function pledge() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pledge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ featureId: feature.id, locale: loc.code, useSavedCard: Boolean(card && useSaved) }),
      });
      const data = await res.json();
      if (res.ok && data.ok) { onPledged(); return; }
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
            <Lock size={12} /> {t.modalBadge}
          </div>
          <h2 id="pledge-title" className="text-xl font-semibold leading-snug">{title}</h2>
          <p className="mt-1 text-sm text-white/85">{desc}</p>
        </div>

        <div className="space-y-4 px-6 py-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">{t.chargedToday}</div>
              <div className="text-3xl font-bold text-gray-900">{zero}</div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wide text-gray-500">{t.onlyIfShips}</div>
              <div className="text-xl font-semibold text-gray-900">{price}</div>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm text-gray-700">
            <li className="flex gap-2.5">
              <CreditCard size={18} className="mt-0.5 shrink-0 text-[#0a66c2]" />
              <span>{t.b1}</span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>{fmt(t.b2, { price })}</span>
            </li>
            <li className="flex gap-2.5">
              <CalendarClock size={18} className="mt-0.5 shrink-0 text-amber-600" />
              <span>{fmt(t.b3, { date: deadline })}</span>
            </li>
          </ul>

          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          <button
            onClick={pledge}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0a66c2] py-3 text-base font-semibold text-white transition hover:bg-[#004182] disabled:opacity-70"
          >
            {loading ? <MiniOrb size={24} /> : card && useSaved ? <Zap size={16} /> : <Lock size={16} />}
            {loading ? t.opening : card && useSaved ? `Pledge ${price} · 1 click` : fmt(t.pledgeBtn, { price })}
          </button>
          {card && (
            <div className="-mt-1 text-center text-xs text-gray-500">
              {useSaved ? (
                <>Using saved <span className="font-semibold capitalize text-gray-700">{card.brand} •••• {card.last4}</span> · <button onClick={() => setUseSaved(false)} className="underline hover:text-gray-700">use a different card</button></>
              ) : (
                <button onClick={() => setUseSaved(true)} className="underline hover:text-gray-700">use saved {card.brand} •••• {card.last4}</button>
              )}
            </div>
          )}
          <p className="text-center text-xs text-gray-400">{t.testNote}</p>
        </div>
      </div>
    </div>
  );
}
