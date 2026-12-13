"use client";

import { useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Columns3, Loader2, Rocket, Search, Target } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MiniOrb } from "@/components/MiniOrb";
import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";
import { useNow } from "@/hooks/useNow";
import { getLocale } from "@/lib/i18n";
import { formatMoney, formatUsd, type Feature, type Pledge } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SortKey = "upvotes" | "revenue";

const COLUMNS = ["Feature", "Status", "Upvotes", "Committed", "Pledgers", "Expiry", "Action"] as const;
type Column = (typeof COLUMNS)[number];

const PLEDGE_TONE: Record<string, string> = {
  pledged: "text-amber-700",
  charged: "text-emerald-700",
  failed: "text-red-700",
  expired: "text-slate-400",
};

export function FeatureTable({
  features, pledges, sort, busyKey, loaded, onShip,
}: {
  features: Feature[];
  pledges: Pledge[];
  sort: SortKey;
  busyKey: string | null;
  loaded: boolean;
  onShip: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState<Column[]>([...COLUMNS]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...features]
      .filter((f) => !q || f.title.toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
      .sort((a, b) => (sort === "upvotes" ? b.upvotes - a.upvotes : b.committed_cents - a.committed_cents));
  }, [features, query, sort]);

  const show = (c: Column) => visible.includes(c);
  const toggle = (c: Column) => setVisible((v) => (v.includes(c) ? v.filter((x) => x !== c) : [...v, c]));

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search features…" value={query} onChange={(e) => setQuery(e.target.value)} className="w-64 pl-9" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm"><Columns3 size={14} /> Columns</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {COLUMNS.map((c) => (
              <DropdownMenuCheckboxItem key={c} checked={visible.includes(c)} onCheckedChange={() => toggle(c)} onSelect={(e) => e.preventDefault()}>
                {c}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <TooltipProvider delayDuration={100}>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 pl-5">#</TableHead>
              {show("Feature") && <TableHead>Feature</TableHead>}
              {show("Status") && <TableHead>Status</TableHead>}
              {show("Upvotes") && <TableHead className="text-right">Free upvotes</TableHead>}
              {show("Committed") && <TableHead className="text-right">Committed</TableHead>}
              {show("Pledgers") && <TableHead>Pledgers</TableHead>}
              {show("Expiry") && <TableHead>Expiry</TableHead>}
              {show("Action") && <TableHead className="pr-5 text-right">Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!loaded &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}><TableCell colSpan={8}><div className="h-9 animate-pulse rounded-md bg-muted" /></TableCell></TableRow>
              ))}
            {loaded && rows.length === 0 && (
              <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">No features match “{query}”.</TableCell></TableRow>
            )}
            {loaded &&
              rows.map((f, i) => (
                <FeatureRow
                  key={f.id}
                  feature={f}
                  rank={i + 1}
                  pledges={pledges.filter((p) => p.feature_id === f.id)}
                  busy={busyKey === `ship-${f.id}`}
                  show={show}
                  onShip={() => onShip(f.id)}
                />
              ))}
          </TableBody>
        </Table>
      </TooltipProvider>
    </div>
  );
}

function FeatureRow({
  feature, rank, pledges, busy, show, onShip,
}: {
  feature: Feature;
  rank: number;
  pledges: Pledge[];
  busy: boolean;
  show: (c: Column) => boolean;
  onShip: () => void;
}) {
  const cents = useAnimatedNumber(feature.committed_cents);
  const now = useNow();
  const daysLeft = now === null ? 30 : Math.max(0, Math.ceil((new Date(feature.expires_at).getTime() - now) / 86_400_000));
  const shipped = feature.status === "shipped";
  const active = pledges.filter((p) => p.status !== "expired");
  const isHero = feature.id === "ai_slop_filter";

  return (
    <TableRow className={cn("h-[72px]", isHero && "bg-sky-300/[0.07] hover:bg-sky-300/10")}>
      <TableCell className="pl-5 font-medium tabular-nums text-muted-foreground">{rank}</TableCell>
      {show("Feature") && (
        <TableCell className="max-w-[320px]">
          <div className="truncate font-medium">{feature.title}</div>
          <div className="truncate text-xs text-muted-foreground">{feature.description}</div>
        </TableCell>
      )}
      {show("Status") && (
        <TableCell>
          <Badge variant="outline" className={cn("whitespace-nowrap", shipped ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-700" : "text-muted-foreground")}>
            {shipped ? "Shipped" : "Open"}
          </Badge>
        </TableCell>
      )}
      {show("Upvotes") && <TableCell className="text-right tabular-nums text-muted-foreground">{feature.upvotes.toLocaleString()}</TableCell>}
      {show("Committed") && (
        <TableCell className="text-right">
          <span key={feature.committed_cents} className="flash inline-block rounded px-1.5 font-semibold tabular-nums text-emerald-700">{formatUsd(cents)}</span>
        </TableCell>
      )}
      {show("Pledgers") && (
        <TableCell className="min-w-[120px]">
          {active.length === 0 ? (
            <span className="text-xs text-muted-foreground">None yet</span>
          ) : (
            <div className="flex -space-x-2">
              {active.slice(0, 6).map((p) => {
                const loc = getLocale(p.locale);
                return (
                  <Tooltip key={p.id}>
                    <TooltipTrigger asChild>
                      <Avatar className="size-8 ring-2 ring-card hover:z-10">
                        <AvatarFallback className="bg-secondary text-base">{loc.flag}</AvatarFallback>
                      </Avatar>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="font-semibold">{loc.country}</p>
                      <p className="text-xs">{formatMoney(p.charge_amount ?? p.amount_cents, p.currency, loc.tag)} · {p.currency.toUpperCase()}</p>
                      <p className={cn("text-xs capitalize", PLEDGE_TONE[p.status])}>
                        {p.status === "pledged" ? "card saved, $0 charged" : p.status === "charged" ? "charged off-session" : p.status === "failed" ? "declined · Payment Link sent" : p.status}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
              {active.length > 6 && <Avatar className="size-8 ring-2 ring-card"><AvatarFallback className="bg-secondary text-xs">+{active.length - 6}</AvatarFallback></Avatar>}
            </div>
          )}
        </TableCell>
      )}
      {show("Expiry") && (
        <TableCell className="whitespace-nowrap">
          {shipped ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-700"><CalendarClock size={13} /> {daysLeft}d left</span>
          )}
        </TableCell>
      )}
      {show("Action") && (
        <TableCell className="pr-5 text-right">
          {feature.threshold_cents ? (
            <AutopilotAction feature={feature} />
          ) : (
          <Button size="sm" onClick={onShip} disabled={shipped || busy} variant={shipped ? "secondary" : "default"} className="whitespace-nowrap">
            {busy ? <Loader2 size={14} className="animate-spin" /> : shipped ? <CheckCircle2 size={14} /> : <Rocket size={14} />}
            {shipped ? "Shipped" : busy ? "Charging…" : "Ship & charge"}
          </Button>
          )}
        </TableCell>
      )}
    </TableRow>
  );
}

const BUILD_LABEL: Record<string, string> = {
  spawning: "Spawning sandbox…", coding: "Agent coding…", testing: "Running tests…", pr_open: "PR open", merged: "Merged: go live",
};

function AutopilotAction({ feature }: { feature: Feature }) {
  const b = feature.build_status;
  if (b === "idle") {
    return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground"><Target size={13} /> Auto-builds at {formatUsd(feature.threshold_cents ?? 0)}</span>;
  }
  if (b === "live") return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><CheckCircle2 size={14} /> Live</span>;
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold", b === "merged" ? "text-emerald-700" : "text-sky-700")}>
      {b !== "merged" && <MiniOrb size={22} />} {BUILD_LABEL[b]}
    </span>
  );
}
