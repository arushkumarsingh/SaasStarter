"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell, Bookmark, BriefcaseBusiness, CheckCircle2, Globe2, Home, Hourglass, Languages, Lock, MessageCircle,
  MessageSquareText, Repeat2, Search, Send, Sparkles, ThumbsUp, TriangleAlert, Users,
} from "lucide-react";
import { useLiveData } from "@/hooks/useLiveData";
import { PledgeModal } from "@/components/PledgeModal";
import { DEMO_USER_ID, formatUsd, type Feature, type Pledge } from "@/lib/types";

const MAIN_FEATURE = "ai_slop_filter";
const SECOND_FEATURE = "bs_translator";

type Post = {
  id: string;
  author: string;
  headline: string;
  initials: string;
  color: string;
  time: string;
  body: string;
  isAiSlop: boolean;
  reactions: number;
  comments: number;
  reposts: number;
  attachment?: { title: string; subtitle: string };
};

const POSTS: Post[] = [
  {
    id: "p1",
    author: "Priya Natarajan",
    headline: "Staff Engineer · Open-source maintainer",
    initials: "PN",
    color: "bg-emerald-600",
    time: "2h",
    body:
      "We just open-sourced Tidewater 1.0, our Postgres change-data-capture library. It streams logical replication into Kafka or webhooks with exactly-once delivery. It's been running at 40k events/sec in production for 8 months. Apache-2.0, docs and benchmarks in the repo. PRs welcome, especially for the MySQL adapter.",
    isAiSlop: false,
    reactions: 1284,
    comments: 96,
    reposts: 210,
    attachment: { title: "github.com/tidewater-dev/tidewater", subtitle: "Exactly-once Postgres CDC for Kafka & webhooks ⭐ 3.1k" },
  },
  {
    id: "p2",
    author: "Chad Brennan",
    headline: "Founder & Chief Visionary Officer | 10x Mindset Coach | Ex-Something",
    initials: "CB",
    color: "bg-orange-500",
    time: "5h",
    body:
      "I fired my dog yesterday. 🐕\n\nHere are 7 lessons it taught me about B2B SaaS growth:\n\n1. Loyalty is a lagging indicator.\n2. Fetch is just outbound with extra steps.\n3. Every bark is a feature request.\n\n(4–7 in the comments)\n\nAgree? 👇 #hustle #grindset #leadership",
    isAiSlop: true,
    reactions: 8932,
    comments: 1402,
    reposts: 388,
  },
  {
    id: "p3",
    author: "Marcus Osei",
    headline: "Engineering Manager · Fintech · London",
    initials: "MO",
    color: "bg-indigo-600",
    time: "8h",
    body:
      "We're hiring 2 Senior Backend Engineers (Go/Postgres) in London, hybrid 2 days a week.\n\n💷 £95k–£115k + equity, salary bands are public\n🧪 Process: one 60-min pairing session + one system design chat. No take-homes.\n📅 We reply to every applicant within 5 working days.\n\nDM me or apply via the link.",
    isAiSlop: false,
    reactions: 642,
    comments: 58,
    reposts: 77,
  },
  {
    id: "p4",
    author: "Tyler Vance",
    headline: "Serial Founder (pre-revenue) | Angel | Thought Leader | Keynote Speaker",
    initials: "TV",
    color: "bg-rose-500",
    time: "11h",
    body:
      "Unpopular opinion: If you aren't waking up at 3:45 AM to cold-email VCs, you don't want it badly enough. 💯\n\nSleep is a subscription you can cancel.\n\nRepost if you're a founder 🚀♻️",
    isAiSlop: true,
    reactions: 12041,
    comments: 2210,
    reposts: 1904,
  },
];

function latestPledge(pledges: Pledge[], featureId: string): Pledge | undefined {
  return pledges.find((p) => p.feature_id === featureId && p.demo_user_id === DEMO_USER_ID);
}

export default function FeedPage() {
  const { features, pledges, loaded, realtime } = useLiveData(["features", "pledges"]);
  const [modalFeature, setModalFeature] = useState<Feature | null>(null);
  const [filterOn, setFilterOn] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "warn"; text: string } | null>(null);

  const main = features.find((f) => f.id === MAIN_FEATURE);
  const second = features.find((f) => f.id === SECOND_FEATURE);
  const mainPledge = latestPledge(pledges, MAIN_FEATURE);
  const secondPledge = latestPledge(pledges, SECOND_FEATURE);
  const unlocked = mainPledge?.status === "charged";
  const translatorUnlocked = secondPledge?.status === "charged";

  // Turn the filter off whenever the entitlement goes away (e.g. demo reset).
  const effectiveFilterOn = unlocked && filterOn;

  // Handle return from Stripe Checkout.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const clean = () => window.history.replaceState(null, "", "/");
    let t: ReturnType<typeof setTimeout> | undefined;
    if (params.get("pledge_success") && sessionId) {
      clean();
      fetch("/api/pledge/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId }),
      })
        .then((r) => r.json())
        .then((d) => {
          setToast(d.pledge ? { kind: "ok", text: "Card saved: $0.00 charged today. You'll be charged only if it ships." } : { kind: "warn", text: d.error || "Could not confirm pledge" });
        })
        .catch(() => setToast({ kind: "warn", text: "Could not confirm pledge" }));
    } else if (params.get("pledge_canceled")) {
      clean();
      t = setTimeout(() => setToast({ kind: "warn", text: "Checkout canceled. No card saved." }), 0);
    } else if (params.get("recovered")) {
      clean();
      t = setTimeout(() => setToast({ kind: "ok", text: "Payment received. Your feature is unlocking now." }), 0);
    }
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const hiddenCount = useMemo(() => (effectiveFilterOn ? POSTS.filter((p) => p.isAiSlop).length : 0), [effectiveFilterOn]);

  return (
    <div className="min-h-screen">
      {/* Top nav */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0a66c2] text-lg font-black text-white">pf</div>
          <div className="hidden items-center gap-2 rounded-md bg-[#edf3f8] px-3 py-1.5 text-sm text-gray-500 sm:flex sm:w-64">
            <Search size={16} /> Search
          </div>
          <nav className="ml-auto flex items-center gap-1 text-gray-500">
            {[
              { icon: Home, label: "Home", active: true },
              { icon: Users, label: "Network" },
              { icon: BriefcaseBusiness, label: "Jobs" },
              { icon: MessageSquareText, label: "Messaging" },
              { icon: Bell, label: "Notifications" },
            ].map(({ icon: Icon, label, active }) => (
              <div key={label} className={`hidden flex-col items-center px-3 text-[11px] md:flex ${active ? "border-b-2 border-gray-900 text-gray-900" : ""}`}>
                <Icon size={20} />
                <span className="py-0.5">{label}</span>
              </div>
            ))}
            <div className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-sky-700 text-xs font-semibold text-white">AR</div>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-4 py-5 md:grid-cols-[220px_1fr] lg:grid-cols-[220px_1fr_280px]">
        {/* Left: profile */}
        <aside className="hidden md:block">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="h-14 bg-gradient-to-r from-sky-700 to-indigo-600" />
            <div className="-mt-8 px-4 pb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-sky-700 text-xl font-semibold text-white">AR</div>
              <div className="mt-2 font-semibold">Alex Rivera</div>
              <div className="text-xs text-gray-500">Senior PM · B2B SaaS · San Francisco</div>
            </div>
            <div className="border-t border-gray-100 px-4 py-3 text-xs text-gray-500">
              <div className="flex justify-between"><span>Profile viewers</span><span className="font-semibold text-[#0a66c2]">142</span></div>
              <div className="mt-1 flex justify-between"><span>Post impressions</span><span className="font-semibold text-[#0a66c2]">2,931</span></div>
            </div>
            <div className="flex items-center gap-2 border-t border-gray-100 px-4 py-3 text-xs font-medium text-gray-700"><Bookmark size={14} /> Saved items</div>
          </div>
        </aside>

        {/* Center: feature bar + feed */}
        <section className="min-w-0 space-y-3">
          <FeatureBar
            feature={main}
            pledge={mainPledge}
            loaded={loaded}
            filterOn={effectiveFilterOn}
            onToggle={() => setFilterOn((v) => !v)}
            onPledge={() => main && setModalFeature(main)}
          />

          {hiddenCount > 0 && (
            <div className="slide-in flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-sm font-medium text-emerald-800">
              <Sparkles size={16} /> {hiddenCount} AI-slop posts hidden. Your feed is human again.
            </div>
          )}

          {/* Composer */}
          <div className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-700 text-sm font-semibold text-white">AR</div>
              <div className="flex-1 rounded-full border border-gray-300 px-4 py-2.5 text-sm text-gray-500">Start a post</div>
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
                    translator={{ feature: second, pledge: secondPledge, unlocked: translatorUnlocked }}
                    onPledgeTranslator={() => second && setModalFeature(second)}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* Right: news */}
        <aside className="hidden space-y-3 lg:block">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="mb-2 text-sm font-semibold">Trending now</div>
            <ul className="space-y-2.5 text-sm">
              {["Postgres 19 ships async I/O", "EU AI Act: what changes in 2027", "Remote hiring rebounds in London", "Why upvotes lie to PMs"].map((t, i) => (
                <li key={t}>
                  <div className="font-medium text-gray-800">{t}</div>
                  <div className="text-xs text-gray-500">{["4h ago", "6h ago", "1d ago", "just now"][i]} · {[12_400, 8_310, 5_022, 914][i].toLocaleString()} readers</div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-dashed border-[#0a66c2]/40 bg-white p-4 text-xs text-gray-600">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#0a66c2]"><Lock size={12} /> Powered by FeaturePledge</div>
            Locked features are pre-orders. You pledge with a saved card ($0 today) and pay only if the team ships within 30 days.
          </div>
          <div className="px-2 text-[11px] text-gray-400">
            Realtime: <span className={realtime === "live" ? "text-emerald-600" : "text-amber-600"}>{realtime}</span>
          </div>
        </aside>
      </main>

      {modalFeature && <PledgeModal feature={modalFeature} onClose={() => setModalFeature(null)} />}

      {toast && (
        <div className={`slide-in fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-lg ${toast.kind === "ok" ? "bg-gray-900" : "bg-amber-600"}`}>
          {toast.text}
        </div>
      )}
    </div>
  );
}

function FeatureBar({
  feature, pledge, loaded, filterOn, onToggle, onPledge,
}: {
  feature?: Feature;
  pledge?: Pledge;
  loaded: boolean;
  filterOn: boolean;
  onToggle: () => void;
  onPledge: () => void;
}) {
  const status = pledge?.status;
  const price = formatUsd(feature?.pledge_price_cents ?? 500);

  let content: React.ReactNode;
  if (!loaded || !feature) {
    content = <div className="h-11 w-72 animate-pulse rounded-full bg-gray-100" />;
  } else if (status === "charged") {
    content = (
      <div key="unlocked" className="pop flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2.5 text-[15px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 size={18} /> AI-Slop Filter: Unlocked!
        </span>
        <button
          onClick={onToggle}
          role="switch"
          aria-checked={filterOn}
          className="group inline-flex items-center gap-2.5 text-sm font-medium text-gray-700"
        >
          <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ${filterOn ? "bg-emerald-500" : "bg-gray-300"}`}>
            <span className={`absolute left-0 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-300 ${filterOn ? "translate-x-[22px]" : "translate-x-0.5"}`} />
          </span>
          {filterOn ? "ON" : "OFF"}
        </button>
      </div>
    );
  } else if (status === "pledged") {
    content = (
      <span key="pledged" className="pop inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-2.5 text-[15px] font-semibold text-amber-800 ring-1 ring-amber-200">
        <Hourglass size={18} className="animate-pulse" /> Pledged ({price}): Waiting for Ship
      </span>
    );
  } else if (status === "failed") {
    content = (
      <a
        key="failed"
        href={pledge?.recovery_url ?? "#"}
        className="pop inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2.5 text-[15px] font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
      >
        <TriangleAlert size={18} /> Card declined at ship time. Pay {price} to unlock →
      </a>
    );
  } else if (feature.status === "shipped") {
    content = (
      <span className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2.5 text-[15px] font-semibold text-gray-500">
        <Lock size={16} /> AI-Slop Filter shipped. Pre-order window closed
      </span>
    );
  } else {
    content = (
      <button
        key="locked"
        onClick={onPledge}
        className="inline-flex items-center gap-2 rounded-full bg-gray-900 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-black"
      >
        <Lock size={16} /> AI-Slop Filter: Pre-order ({price})
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">Feed controls</div>
        {status === "expired" && <div className="text-xs text-gray-500">Your last pledge expired. Card was never charged.</div>}
      </div>
      {content}
      {status === "pledged" && (
        <div className="mt-2 text-xs text-gray-500">
          Card saved, $0.00 charged. Auto-expires {new Date(feature!.expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })} if it doesn&apos;t ship.
        </div>
      )}
    </div>
  );
}

function PostCard({
  post, translator, onPledgeTranslator,
}: {
  post: Post;
  translator: { feature?: Feature; pledge?: Pledge; unlocked: boolean };
  onPledgeTranslator: () => void;
}) {
  const [translated, setTranslated] = useState(false);
  const tStatus = translator.pledge?.status;
  const plain =
    post.id === "p2"
      ? "My dog left. I'm turning it into content so you'll engage with my post."
      : "I don't have revenue, so I'm posting about sleep deprivation instead.";

  return (
    <article className="rounded-xl border border-gray-200 bg-white">
      <div className="flex gap-3 px-4 pt-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white ${post.color}`}>{post.initials}</div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900">{post.author}</div>
          <div className="truncate text-xs text-gray-500">{post.headline}</div>
          <div className="flex items-center gap-1 text-xs text-gray-500">{post.time} · <Globe2 size={11} /></div>
        </div>
      </div>
      <div className="whitespace-pre-line px-4 py-3 text-sm leading-relaxed text-gray-800">{translated ? plain : post.body}</div>

      {post.attachment && (
        <div className="mx-4 mb-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
          <div className="text-sm font-semibold text-gray-800">{post.attachment.title}</div>
          <div className="text-xs text-gray-500">{post.attachment.subtitle}</div>
        </div>
      )}

      {post.isAiSlop && (
        <div className="px-4 pb-2">
          {translator.unlocked ? (
            <button onClick={() => setTranslated((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <Languages size={13} /> {translated ? "Show original" : "Translate Corporate BS"}
            </button>
          ) : tStatus === "pledged" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <Hourglass size={13} /> Translator pledged: waiting for ship
            </span>
          ) : translator.feature?.status === "open" ? (
            <button onClick={onPledgeTranslator} className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-50">
              <Lock size={12} /> Translate Corporate BS ({formatUsd(translator.feature.pledge_price_cents)})
            </button>
          ) : null}
        </div>
      )}

      <div className="flex items-center justify-between border-b border-gray-100 px-4 pb-2 text-xs text-gray-500">
        <span>👍❤️💡 {post.reactions.toLocaleString()}</span>
        <span>{post.comments.toLocaleString()} comments · {post.reposts.toLocaleString()} reposts</span>
      </div>
      <div className="grid grid-cols-4 px-2 py-1 text-sm font-medium text-gray-600">
        {[{ i: ThumbsUp, l: "Like" }, { i: MessageCircle, l: "Comment" }, { i: Repeat2, l: "Repost" }, { i: Send, l: "Send" }].map(({ i: Icon, l }) => (
          <div key={l} className="flex items-center justify-center gap-1.5 rounded-md py-2.5 hover:bg-gray-100"><Icon size={17} /> <span className="hidden sm:inline">{l}</span></div>
        ))}
      </div>
    </article>
  );
}
