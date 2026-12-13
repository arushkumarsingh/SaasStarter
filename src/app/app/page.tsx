"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Bell, BriefcaseBusiness, CheckCircle2, ChevronDown, Ellipsis, Globe, Globe2, Grid3x3, Home, Hourglass, ImageIcon, Languages,
  Lock, Megaphone, MessageCircle, MessageSquareText, Newspaper, Repeat2, Search, Send, ShieldCheck, Sparkles, SquarePen,
  Loader2, Moon, ThumbsUp, TriangleAlert, Users, Video, X,
} from "lucide-react";
import { useLiveData } from "@/hooks/useLiveData";
import { useLocale } from "@/hooks/useLocale";
import { PledgeModal } from "@/components/PledgeModal";
import { Avatar } from "@/components/Avatar";
import { LanguageMenu } from "@/components/LanguageMenu";
import { fmt, type Dict, type LocaleInfo } from "@/lib/i18n";
import { DEMO_USER_ID, formatMoney, type Feature, type Pledge } from "@/lib/types";

const MAIN_FEATURE = "ai_slop_filter";
const SECOND_FEATURE = "bs_translator";
const DARK_FEATURE = "dark_mode";

type PostKey = "p1" | "p2" | "p3" | "p4";
type Post = {
  id: PostKey;
  author: string;
  headline: string;
  initials: string;
  color: string;
  time: string;
  degree?: string;
  likedBy?: string;
  isAiSlop: boolean;
  reactions: number;
  comments: number;
  reposts: number;
  attachment?: { title: string; subtitle: string };
};

const POSTS: Post[] = [
  {
    id: "p1", author: "Nikhil Rao", headline: "Staff Engineer · Open-source maintainer · Bengaluru", initials: "NR", color: "bg-emerald-600",
    time: "2h", degree: "1st", likedBy: "Ananya Iyer", isAiSlop: false, reactions: 1284, comments: 96, reposts: 210,
    attachment: { title: "github.com/tidewater-dev/tidewater", subtitle: "Exactly-once Postgres CDC for Kafka & webhooks ⭐ 3.1k" },
  },
  {
    id: "p2", author: "Chad Brennan", headline: "Founder & Chief Visionary Officer | 10x Mindset Coach | Ex-Something", initials: "CB", color: "bg-orange-500",
    time: "5h", degree: "2nd", isAiSlop: true, reactions: 8932, comments: 1402, reposts: 388,
  },
  {
    id: "p3", author: "Meera Krishnan", headline: "Engineering Manager · Fintech · London", initials: "MK", color: "bg-indigo-600",
    time: "8h", degree: "2nd", isAiSlop: false, reactions: 642, comments: 58, reposts: 77,
  },
  {
    id: "p4", author: "Tyler Vance", headline: "Serial Founder (pre-revenue) | Angel | Thought Leader | Keynote Speaker", initials: "TV", color: "bg-rose-500",
    time: "11h", degree: "3rd+", isAiSlop: true, reactions: 12041, comments: 2210, reposts: 1904,
  },
];

const MESSAGES = [
  { name: "Founders Circle", preview: "post", date: "Dec 12", initials: "FC", color: "bg-sky-600" },
  { name: "Rhea Kapoor", preview: "Rhea: got it. if you're working on it full-time and looking to…", date: "Dec 11", initials: "RK", color: "bg-fuchsia-600", online: true },
  { name: "Dev Malhotra", preview: "Dev: Hi Arush, glad to get connected", date: "Dec 10", initials: "DM", color: "bg-teal-600", unread: true },
  { name: "Isha Verma", preview: "Isha: Figured you are deep in product sprints for Xpectra", date: "Dec 8", initials: "IV", color: "bg-amber-600" },
  { name: "Kabir Anand", preview: "post", date: "Dec 7", initials: "KA", color: "bg-violet-600", online: true },
  { name: "Sana Qureshi", preview: "You: Thanks for the heads up", date: "Dec 5", initials: "SQ", color: "bg-rose-600" },
];

function latestPledge(pledges: Pledge[], featureId: string): Pledge | undefined {
  return pledges.find((p) => p.feature_id === featureId && p.demo_user_id === DEMO_USER_ID);
}

export default function FeedPage() {
  const { features, pledges, loaded, realtime } = useLiveData(["features", "pledges"]);
  const { loc, t, setLocale } = useLocale();
  const [modalFeature, setModalFeature] = useState<Feature | null>(null);
  const [filterOn, setFilterOn] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "warn"; key: "toastSaved" | "toastCanceled" | "toastRecovered" | "toastFail"; extra?: string } | null>(null);

  const main = features.find((f) => f.id === MAIN_FEATURE);
  const second = features.find((f) => f.id === SECOND_FEATURE);
  const mainPledge = latestPledge(pledges, MAIN_FEATURE);
  const secondPledge = latestPledge(pledges, SECOND_FEATURE);
  const unlocked = mainPledge?.status === "charged";
  const translatorUnlocked = secondPledge?.status === "charged";
  const dark = features.find((f) => f.id === DARK_FEATURE);
  const darkPledge = latestPledge(pledges, DARK_FEATURE);
  // v2 of the front end: the whole feed re-themes for everyone the moment the PM clicks Go Live.
  const darkLive = dark?.build_status === "live";

  // Turn the filter off whenever the entitlement goes away (e.g. demo reset).
  const effectiveFilterOn = unlocked && filterOn;

  // Handle return from Stripe Checkout.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const clean = () => window.history.replaceState(null, "", "/app");
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (params.get("pledge_success") && sessionId) {
      clean();
      fetch("/api/pledge/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((d) => setToast(d.pledge ? { kind: "ok", key: "toastSaved" } : { kind: "warn", key: "toastFail", extra: d.error }))
        .catch(() => setToast({ kind: "warn", key: "toastFail" }));
    } else if (params.get("pledge_canceled")) {
      clean();
      timer = setTimeout(() => setToast({ kind: "warn", key: "toastCanceled" }), 0);
    } else if (params.get("recovered")) {
      clean();
      timer = setTimeout(() => setToast({ kind: "ok", key: "toastRecovered" }), 0);
    }
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const hiddenCount = useMemo(() => (effectiveFilterOn ? POSTS.filter((p) => p.isAiSlop).length : 0), [effectiveFilterOn]);
  const zero = formatMoney(0, loc.currency, loc.tag);

  return (
    <div className={`min-h-screen bg-[#f4f2ee] transition-colors duration-700 ${darkLive ? "feed-dark" : ""}`}>
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-[52px] max-w-[1128px] items-center gap-2 px-3">
          <Link href="/" aria-label="SaasStarter home" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#0a66c2] text-xl font-black text-white">S</Link>
          <div className="ml-1 hidden h-9 w-[220px] items-center gap-2 rounded-md bg-[#edf3f8] px-3 text-sm text-gray-500 lg:flex">
            <Search size={16} /> {t.search}
          </div>
          <nav className="ml-auto flex items-center">
            {[
              { icon: Home, label: t.home, active: true },
              { icon: Users, label: t.network, badge: 1 },
              { icon: BriefcaseBusiness, label: t.jobs },
              { icon: MessageSquareText, label: t.messaging },
              { icon: Bell, label: t.notifications, badge: 4 },
            ].map(({ icon: Icon, label, active, badge }) => (
              <div key={label} className={`relative hidden h-[52px] min-w-[72px] flex-col items-center justify-center px-1 text-[12px] md:flex ${active ? "border-b-2 border-gray-900 text-gray-900" : "text-gray-500"}`}>
                <div className="relative">
                  <Icon size={22} />
                  {badge && <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">{badge}</span>}
                </div>
                <span className="max-w-[84px] truncate">{label}</span>
              </div>
            ))}
            <div className="ml-2 flex flex-col items-center border-l border-gray-200 pl-4 text-[12px] text-gray-500">
              <Avatar size={24} />
              <span>{t.me} ▾</span>
            </div>
            <div className="ml-3 hidden flex-col items-center text-[12px] text-gray-500 xl:flex"><Grid3x3 size={20} /><span>{t.forBusiness} ▾</span></div>
            <LanguageMenu loc={loc} label={t.language} onChange={setLocale} />
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1128px] grid-cols-1 gap-6 px-3 py-5 md:grid-cols-[225px_minmax(0,1fr)] lg:grid-cols-[225px_minmax(0,555px)_300px]">
        {/* Left: profile */}
        <aside className="hidden space-y-2 md:block">
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
            <div className="h-14 bg-gradient-to-r from-slate-700 via-sky-800 to-indigo-700" />
            <div className="-mt-9 px-3 pb-3">
              <Avatar size={72} className="border-2 border-white" />
              <div className="mt-2 flex items-center gap-1 text-[16px] font-semibold leading-tight">Arush Kumar Singh <ShieldCheck size={14} className="text-gray-600" /></div>
              <div className="mt-0.5 text-[12px] leading-snug text-gray-900">Building Xpectra || IIT Kanpur&apos;23</div>
              <div className="mt-1 text-[12px] text-gray-500">Bengaluru, Karnataka</div>
              <div className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-gray-900"><span className="flex h-6 w-6 items-center justify-center rounded bg-black text-[10px] text-white">✕</span> Xpectra</div>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white px-3 py-3">
            <div className="flex items-center justify-between text-[14px] font-semibold">{t.analytics} <span className="text-gray-400">›</span></div>
            <div className="mt-3 space-y-3 text-[12px] text-gray-600">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2"><span>{t.profileViewers}</span><span className="text-xl font-semibold text-[#0a66c2]">609</span></div>
              <div className="flex items-center justify-between"><span>{t.postImpressions}</span><span className="text-xl font-semibold text-[#0a66c2]">64</span></div>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white px-3 py-3">
            <div className="flex items-center justify-between text-[14px] font-semibold">{t.manage} <span className="text-gray-400">−</span></div>
            <div className="mt-3 space-y-3 text-[13px] font-semibold text-gray-800">
              <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded bg-black text-xs text-white">✕</span> Xpectra</div>
              <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded bg-gray-100 text-xs text-gray-500">M</span> Mirror-mind22</div>
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white px-3 py-3 text-[12px]">
            <div className="flex items-center gap-2 text-[13px] font-semibold"><Megaphone size={16} /> {t.advertise}</div>
            <div className="mt-3 border-t border-gray-100 pt-2 text-gray-500">{t.growBusiness}</div>
            <div className="mt-1.5 flex items-center gap-2 font-semibold text-gray-800"><span className="h-3.5 w-3.5 rounded-sm bg-amber-500" /> {t.tryPremium}</div>
          </div>
        </aside>

        {/* Center: feature bar + feed */}
        <section className="min-w-0 space-y-2">
          <FeatureBar
            t={t}
            loc={loc}
            feature={main}
            pledge={mainPledge}
            loaded={loaded}
            filterOn={effectiveFilterOn}
            onToggle={() => setFilterOn((v) => !v)}
            onPledge={() => main && setModalFeature(main)}
          />

          {dark && !darkLive && <DarkModeBar feature={dark} pledge={darkPledge} loc={loc} onPledge={() => setModalFeature(dark)} />}
          {darkLive && (
            <div className="slide-in flex items-center justify-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 py-2 text-sm font-medium text-indigo-800">
              <Moon size={16} /> Dark Mode just shipped, built by an agent and merged as PR #{dark?.pr_number}
            </div>
          )}

          {hiddenCount > 0 && (
            <div className="slide-in flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-sm font-medium text-emerald-800">
              <Sparkles size={16} /> {fmt(t.hidden, { n: hiddenCount })}
            </div>
          )}

          <div className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-2">
              <Avatar size={48} />
              <div className="flex-1 rounded-full border border-gray-400 px-4 py-3 text-sm font-medium text-gray-500">{t.startPost}</div>
            </div>
            <div className="mt-2 flex justify-around text-sm font-semibold text-gray-600">
              <span className="flex items-center gap-2 py-1.5"><Video size={20} className="text-green-600" /> {t.video}</span>
              <span className="flex items-center gap-2 py-1.5"><ImageIcon size={20} className="text-sky-600" /> {t.photo}</span>
              <span className="flex items-center gap-2 py-1.5"><Newspaper size={20} className="text-orange-600" /> {t.article}</span>
            </div>
          </div>

          {POSTS.map((post) => {
            const hidden = effectiveFilterOn && post.isAiSlop;
            return (
              <div
                key={post.id}
                className={`grid transition-all duration-500 ease-in-out ${hidden ? "grid-rows-[0fr] opacity-0 -translate-x-6 scale-[0.98]" : "grid-rows-[1fr] opacity-100"}`}
                aria-hidden={hidden}
              >
                <div className="overflow-hidden">
                  <PostCard
                    post={post}
                    t={t}
                    loc={loc}
                    translator={{ feature: second, pledge: secondPledge, unlocked: translatorUnlocked }}
                    onPledgeTranslator={() => second && setModalFeature(second)}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* Right: footer links */}
        <aside className="hidden lg:block">
          <div className="sticky top-16 space-y-3 text-center text-[12px] text-gray-500">
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 pt-6"><span>{t.about}</span><span>{t.accessibility}</span><span>{t.helpCenter}</span><span>{t.privacy}</span><span>{t.adChoices}</span><span>{t.advertising}</span><span>{t.businessServices}</span><span>{t.getApp}</span><span>{t.more}</span></div>
            <div className="flex items-center justify-center gap-1.5 pt-2 font-semibold text-[#0a66c2]"><span className="flex h-4 w-4 items-center justify-center rounded-sm bg-[#0a66c2] text-[10px] font-black text-white">S</span> {t.corp}</div>
            <div className="pt-2 text-[11px] text-gray-400">Realtime: <span className={realtime === "live" ? "text-emerald-600" : "text-amber-600"}>{realtime}</span></div>
          </div>
        </aside>
      </main>

      {/* Messaging dock */}
      <div className="fixed bottom-0 right-6 z-30 hidden w-[330px] overflow-hidden rounded-t-lg border border-gray-300 bg-white shadow-xl xl:block">
        <div className="flex items-center gap-2 border-b border-gray-200 px-3 py-2.5">
          <div className="relative"><Avatar size={32} /><span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-green-600" /></div>
          <div className="text-sm font-semibold">{t.messaging}</div>
          <div className="ml-auto flex gap-3 text-gray-600"><Ellipsis size={18} /><SquarePen size={17} /><ChevronDown size={18} /></div>
        </div>
        <div className="border-b border-gray-200 px-3 py-2">
          <div className="flex items-center gap-2 rounded bg-[#edf3f8] px-3 py-2 text-sm text-gray-500"><Search size={15} /> {t.searchMessages}</div>
          <div className="mt-2 grid grid-cols-2 text-center text-sm font-semibold"><span className="border-b-2 border-green-700 pb-1.5 text-green-700">{t.focused}</span><span className="pb-1.5 text-gray-500">{t.other}</span></div>
        </div>
        <ul className="max-h-[300px] overflow-hidden">
          {MESSAGES.map((m) => (
            <li key={m.name} className="flex gap-2.5 border-b border-gray-100 px-3 py-2.5">
              <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white ${m.color}`}>
                {m.initials}
                {m.online && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-green-600" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between text-[13px]"><span className={m.unread ? "font-bold" : "font-semibold"}>{m.name}</span><span className="text-[11px] text-gray-500">{m.date}</span></div>
                <div className="truncate text-[12px] text-gray-500">{m.preview === "post" ? t.youSentPost : m.preview}</div>
              </div>
              {m.unread && <span className="mt-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0a66c2] text-[10px] font-semibold text-white">1</span>}
            </li>
          ))}
        </ul>
      </div>

      {modalFeature && <PledgeModal feature={modalFeature} loc={loc} t={t} onClose={() => setModalFeature(null)} />}

      {toast && (
        <div className={`slide-in fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-lg ${toast.kind === "ok" ? "bg-gray-900" : "bg-amber-600"}`}>
          {fmt(t[toast.key], { zero })}{toast.extra ? ` (${toast.extra})` : ""}
        </div>
      )}
    </div>
  );
}

function DarkModeBar({ feature, pledge, loc, onPledge }: { feature: Feature; pledge?: Pledge; loc: LocaleInfo; onPledge: () => void }) {
  const building = feature.build_status !== "idle" && feature.build_status !== "merged";
  const price = formatMoney(pledge?.charge_amount ?? loc.price, pledge?.currency ?? loc.currency, loc.tag);
  const label: Record<string, string> = { spawning: "Spawning a sandbox…", coding: "An agent is building it…", testing: "Running tests…", pr_open: "Pull request open…", merged: "Built and merged. Going live soon" };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900"><Moon size={16} /> {feature.title}</div>
        <div className="mt-0.5 text-xs text-gray-500">
          {pledge ? (building || feature.build_status === "merged" ? label[feature.build_status] : "Pledged. Almost there, builds automatically at the goal.") : "Funding goal reached? An AI agent builds it and ships it."}
        </div>
      </div>
      {pledge ? (
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-800 ring-1 ring-amber-200">
          {building ? <Loader2 size={15} className="animate-spin" /> : <Hourglass size={15} className="animate-pulse" />} Pledged ({price})
        </span>
      ) : (
        <button onClick={onPledge} className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-black">
          <Lock size={15} /> Dark Mode: Pre-order ({price})
        </button>
      )}
    </div>
  );
}

function FeatureBar({
  t, loc, feature, pledge, loaded, filterOn, onToggle, onPledge,
}: {
  t: Dict;
  loc: LocaleInfo;
  feature?: Feature;
  pledge?: Pledge;
  loaded: boolean;
  filterOn: boolean;
  onToggle: () => void;
  onPledge: () => void;
}) {
  const status = pledge?.status;
  const name = t.filterName;
  // Before pledging: the selected region's price. After: the currency the buyer actually pledged in.
  const price = formatMoney(loc.price, loc.currency, loc.tag);
  const pledgedPrice = pledge ? formatMoney(pledge.charge_amount ?? pledge.amount_cents, pledge.currency, loc.tag) : price;
  const zero = formatMoney(0, pledge?.currency ?? loc.currency, loc.tag);

  let content: React.ReactNode;
  if (!loaded || !feature) {
    content = <div className="h-11 w-72 animate-pulse rounded-full bg-gray-100" />;
  } else if (status === "charged") {
    content = (
      <div key="unlocked" className="pop flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2.5 text-[15px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 size={18} /> {fmt(t.unlocked, { name })}
        </span>
        <button onClick={onToggle} role="switch" aria-checked={filterOn} className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-700">
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ${filterOn ? "bg-emerald-500" : "bg-gray-300"}`}>
            <span className={`absolute left-0 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ${filterOn ? "translate-x-[22px]" : "translate-x-0.5"}`} />
          </span>
          {filterOn ? t.on : t.off}
        </button>
      </div>
    );
  } else if (status === "pledged") {
    content = (
      <span key="pledged" className="pop inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2.5 text-[15px] font-semibold text-amber-800 ring-1 ring-amber-200">
        <Hourglass size={18} className="animate-pulse" /> {fmt(t.pledgedWaiting, { price: pledgedPrice })}
      </span>
    );
  } else if (status === "failed") {
    content = (
      <a key="failed" href={pledge?.recovery_url ?? "#"} className="pop inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2.5 text-[15px] font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100">
        <TriangleAlert size={18} /> {fmt(t.declined, { price: pledgedPrice })}
      </a>
    );
  } else if (feature.status === "shipped") {
    content = (
      <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2.5 text-[15px] font-semibold text-gray-500">
        <Lock size={16} /> {fmt(t.closed, { name })}
      </span>
    );
  } else {
    content = (
      <button key="locked" onClick={onPledge} className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-black">
        <Lock size={16} /> {fmt(t.preorder, { name, price })}
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">{t.feedControls}</div>
        <div className="flex items-center gap-1.5 text-[11px] text-gray-500"><Globe size={12} className="text-[#0a66c2]" /> {fmt(t.crossBorder, { currency: loc.currency.toUpperCase() })}</div>
      </div>
      {content}
      {status === "pledged" && feature && (
        <div className="mt-2 text-xs text-gray-500">
          {fmt(t.savedNote, { zero, date: new Date(feature.expires_at).toLocaleDateString(loc.tag, { month: "short", day: "numeric" }) })}
        </div>
      )}
      {status === "expired" && <div className="mt-2 text-xs text-gray-500">{t.expiredNote}</div>}
    </div>
  );
}

function PostCard({
  post, t, loc, translator, onPledgeTranslator,
}: {
  post: Post;
  t: Dict;
  loc: LocaleInfo;
  translator: { feature?: Feature; pledge?: Pledge; unlocked: boolean };
  onPledgeTranslator: () => void;
}) {
  const [translated, setTranslated] = useState(false);
  const tStatus = translator.pledge?.status;
  const plain = post.id === "p2" ? t.plain2 : t.plain4;

  return (
    <article className="rounded-lg border border-gray-200 bg-white">
      {post.likedBy && (
        <div className="flex items-center gap-2 border-b border-gray-100 px-3 py-2 text-[12px] text-gray-600">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-300 text-[9px] font-semibold text-slate-700">AI</span>
          <b className="font-semibold">{fmt(t.likesThis, { name: post.likedBy })}</b>
          <span className="ml-auto flex gap-3 text-gray-500"><Ellipsis size={16} /><X size={16} /></span>
        </div>
      )}
      <div className="flex gap-2.5 px-3 pt-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${post.color}`}>{post.initials}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[14px] font-semibold text-gray-900">{post.author} {post.degree && <span className="text-[12px] font-normal text-gray-500">· {post.degree}</span>}</div>
          <div className="truncate text-[12px] text-gray-500">{post.headline}</div>
          <div className="flex items-center gap-1 text-[12px] text-gray-500">{post.time} · <Globe2 size={11} /></div>
        </div>
        {!post.likedBy && <span className="flex gap-3 text-gray-500"><Ellipsis size={18} /><X size={18} /></span>}
        {post.likedBy && post.degree !== "1st" && <span className="text-[14px] font-semibold text-[#0a66c2]">{t.follow}</span>}
      </div>
      <div className="whitespace-pre-line px-3 py-2.5 text-[14px] leading-[1.45] text-gray-900">{translated ? plain : t[post.id]}</div>

      {post.attachment && (
        <div className="mx-3 mb-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
          <div className="text-sm font-semibold text-gray-800">{post.attachment.title}</div>
          <div className="text-xs text-gray-500">{post.attachment.subtitle}</div>
        </div>
      )}

      {post.isAiSlop && (
        <div className="px-3 pb-2">
          {translator.unlocked ? (
            <button onClick={() => setTranslated((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <Languages size={13} /> {translated ? t.showOriginal : t.translateBS}
            </button>
          ) : tStatus === "pledged" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <Hourglass size={13} /> {t.translatorPledged}
            </span>
          ) : translator.feature?.status === "open" ? (
            <button onClick={onPledgeTranslator} className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50">
              <Lock size={12} /> {fmt(t.translatorPreorder, { price: formatMoney(loc.price, loc.currency, loc.tag) })}
            </button>
          ) : null}
        </div>
      )}

      <div className="flex items-center justify-between border-b border-gray-100 px-3 pb-2 text-xs text-gray-500">
        <span>👍❤️💡 {post.reactions.toLocaleString(loc.tag)}</span>
        <span>{fmt(t.counts, { c: post.comments.toLocaleString(loc.tag), r: post.reposts.toLocaleString(loc.tag) })}</span>
      </div>
      <div className="grid grid-cols-4 px-2 py-1 text-sm font-medium text-gray-600">
        {[{ i: ThumbsUp, l: t.like }, { i: MessageCircle, l: t.comment }, { i: Repeat2, l: t.repost }, { i: Send, l: t.send }].map(({ i: Icon, l }) => (
          <div key={l} className="flex items-center justify-center gap-1.5 rounded-md py-2.5 hover:bg-gray-100"><Icon size={17} /> <span className="hidden sm:inline">{l}</span></div>
        ))}
      </div>
    </article>
  );
}
