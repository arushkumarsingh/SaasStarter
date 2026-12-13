"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LOCALES, type LocaleCode, type LocaleInfo } from "@/lib/i18n";
import { formatMoney } from "@/lib/types";

export function LanguageMenu({ loc, label, onChange }: { loc: LocaleInfo; label: string; onChange: (c: LocaleCode) => void }) {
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

  return (
    <div ref={ref} className="relative ml-3">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className="flex h-9 items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-800 hover:bg-gray-50"
      >
        <Globe size={15} className="text-[#0a66c2]" />
        <span className="text-base leading-none">{loc.flag}</span>
        <span className="hidden sm:inline">{loc.name}</span>
        <span className="text-gray-400">·</span>
        <span className="tabular-nums text-gray-600">{loc.currency.toUpperCase()}</span>
        <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="listbox" className="slide-in absolute right-0 top-11 z-50 w-72 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl">
          <div className="border-b border-gray-100 bg-gray-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">{label}</div>
          <ul className="max-h-[420px] overflow-y-auto py-1">
            {LOCALES.map((l) => (
              <li key={l.code}>
                <button
                  role="option"
                  aria-selected={l.code === loc.code}
                  onClick={() => { onChange(l.code); setOpen(false); }}
                  className={`flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-gray-50 ${l.code === loc.code ? "bg-sky-50" : ""}`}
                >
                  <span className="text-xl">{l.flag}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{l.name}</span>
                    <span className="block text-xs text-gray-500">{l.country}</span>
                  </span>
                  <span className="text-right text-xs">
                    <span className="block font-semibold tabular-nums text-gray-800">{formatMoney(l.price, l.currency, l.tag)}</span>
                    <span className="block text-gray-400">{l.currency.toUpperCase()}</span>
                  </span>
                  {l.code === loc.code && <Check size={15} className="text-[#0a66c2]" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
