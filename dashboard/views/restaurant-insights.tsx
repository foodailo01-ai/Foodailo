"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import {
  TrendingUp, UtensilsCrossed, Percent, Users, Megaphone, Star, Settings2,
  Radar, Lightbulb, RefreshCw, CheckCircle2, AlertTriangle, MinusCircle, Sparkles,
} from "lucide-react";

interface InsightData {
  insights: any[];
  generatedAt: string;
  windowDays: number;
  sources: { orders: number; dishes: number; ingredients: number; campaigns: number; reviews: number };
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sales: TrendingUp,
  menu: UtensilsCrossed,
  cost: Percent,
  customers: Users,
  marketing: Megaphone,
  reviews: Star,
  operations: Settings2,
};

const CAT_TONE: Record<string, string> = {
  sales: "bg-emerald-50 text-emerald-700 border-emerald-200",
  menu: "bg-amber-50 text-amber-700 border-amber-200",
  cost: "bg-rose-50 text-rose-700 border-rose-200",
  customers: "bg-sky-50 text-sky-700 border-sky-200",
  marketing: "bg-violet-50 text-violet-700 border-violet-200",
  reviews: "bg-yellow-50 text-yellow-700 border-yellow-200",
  operations: "bg-slate-100 text-slate-700 border-slate-200",
};

const TONE_META: Record<string, { label: string; cls: string; icon: React.ComponentType<{ className?: string }> }> = {
  good: { label: "Opportunity", cls: "bg-green-50 text-green-800 border-green-200", icon: CheckCircle2 },
  neutral: { label: "Watch", cls: "bg-amber-50 text-amber-800 border-amber-200", icon: MinusCircle },
  risk: { label: "Risk", cls: "bg-red-50 text-red-700 border-red-200", icon: AlertTriangle },
};

export function InsightEngineSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<InsightData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [tone, setTone] = React.useState("all");
  const [category, setCategory] = React.useState("all");
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    apiFetch<InsightData>(`restaurant/insights?restaurantId=${rid}`)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [rid, tick]);

  const regen = async () => {
    setLoading(true);
    setTick((t) => t + 1);
    await new Promise((r) => setTimeout(r, 700));
    push("Insight engine re-ran over the current data.");
  };

  const insights = data?.insights ?? [];
  const sorted = [...insights].sort((a, b) => order(a.tone) - order(b.tone));
  const filtered = sorted.filter((i) => (tone === "all" || i.tone === tone) && (category === "all" || i.category === category));
  const countFor = (t: string) => insights.filter((i) => i.tone === t).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink-900">
            Business Insight Engine
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-600" />
              </span>
              Auto
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-ink-400">
            Generated {data ? new Date(data.generatedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "…"} · last {data?.windowDays ?? 14} days of live data · {insights.length} signals found
          </p>
        </div>
        <button onClick={regen} disabled={loading} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-xs font-bold text-ink-600 transition hover:bg-ink-50 disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> {loading ? "Analyzing…" : "Rerun engine"}
        </button>
      </div>

      {!data && loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium text-ink-500">Signals detected</p>
              <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-ink-900">{insights.length} <Sparkles className="h-4 w-4 text-brand-500" /></p>
              <p className="mt-0.5 text-xs text-ink-400">auto-generated from live records</p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium text-ink-500"><AlertTriangle className="h-3.5 w-3.5 text-danger" /> Risks</p>
              <p className="mt-1 font-display text-2xl font-bold text-danger">{countFor("risk")}</p>
              <p className="mt-0.5 text-xs text-ink-400">things silently eating margin</p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium text-ink-500"><MinusCircle className="h-3.5 w-3.5 text-amber-500" /> To watch</p>
              <p className="mt-1 font-display text-2xl font-bold text-amber-600">{countFor("neutral")}</p>
              <p className="mt-0.5 text-xs text-ink-400">no action needed yet</p>
            </Card>
            <Card className="p-4">
              <p className="flex items-center gap-1 text-xs font-medium text-ink-500"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Opportunities</p>
              <p className="mt-1 font-display text-2xl font-bold text-success">{countFor("good")}</p>
              <p className="mt-0.5 text-xs text-ink-400">momentum to double-down on</p>
            </Card>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button onClick={() => setTone("all")} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${tone === "all" ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}>All ({insights.length})</button>
            {(["good", "neutral", "risk"] as const).map((t) => {
              const Meta = TONE_META[t];
              const Icon = Meta.icon;
              return (
                <button key={t} onClick={() => setTone(t)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${tone === t ? Meta.cls : "bg-ink-100 text-ink-500 hover:bg-ink-200 border-transparent"}`}>
                  <Icon className="h-3.5 w-3.5" /> {Meta.label} ({countFor(t)})
                </button>
              );
            })}
            <span className="mx-1 h-5 w-px bg-ink-200" />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs font-semibold text-ink-700 outline-none hover:border-brand-300 focus:border-brand-400">
              <option value="all">All areas</option>
              <option value="sales">📈 Sales</option>
              <option value="menu">🍽️ Menu & Dishes</option>
              <option value="cost">💸 Cost & Margin</option>
              <option value="customers">🤝 Customers</option>
              <option value="marketing">📣 Marketing</option>
              <option value="reviews">⭐ Reviews</option>
              <option value="operations">⚙️ Operations</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <Card className="p-10 text-center">
              <Radar className="mx-auto mb-2 h-8 w-8 text-ink-300" />
              <p className="text-sm font-semibold text-ink-700">No signals in this filter</p>
              <p className="mt-1 text-xs text-ink-400">This area looks healthy — widen the filter to see everything.</p>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filtered.map((i) => <InsightCard key={i.id} i={i} />)}
            </div>
          )}
        </>
      )}
    </>
  );
}

function order(t: string) {
  return t === "risk" ? 0 : t === "neutral" ? 1 : 2;
}

function InsightCard({ i }: { i: any }) {
  const Icon = ICONS[i.category] ?? Radar;
  const catTone = CAT_TONE[i.category] ?? "bg-ink-100 text-ink-700 border-ink-200";
  const Meta = TONE_META[i.tone] ?? TONE_META.neutral;
  const ToneIcon = Meta.icon;
  return (
    <Card className={`flex flex-col overflow-hidden border-l-4 ${i.tone === "risk" ? "border-l-danger" : i.tone === "good" ? "border-l-success" : "border-l-amber-400"}`}>
      <div className="flex items-start justify-between gap-3 border-b border-ink-100 p-4 pb-3">
        <div className="flex items-center gap-2">
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${catTone}`}>
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">{catLabel(i.category)}</p>
            <Badge tone={i.tone === "risk" ? "danger" : i.tone === "good" ? "success" : "warning"} className="mt-0.5 px-2 py-0">
              <ToneIcon className="h-3 w-3" /> {Meta.label}
            </Badge>
          </div>
        </div>
        {i.delta && <span className={`rounded-lg px-2 py-1 text-[11px] font-bold ${i.tone === "good" ? "bg-green-50 text-success" : i.tone === "risk" ? "bg-red-50 text-danger" : "bg-amber-50 text-amber-700"}`}>{i.delta}</span>}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <h3 className="font-display text-base font-bold leading-snug text-ink-900">{i.title}</h3>
        <p className="text-sm leading-relaxed text-ink-600">{i.summary}</p>
        {i.evidence?.length > 0 && (
          <ul className="space-y-1">
            {i.evidence.filter(Boolean).map((e: string) => (
              <li key={e} className="flex items-center gap-1.5 text-xs text-ink-500">
                <span className="h-1 w-1 rounded-full bg-ink-300" /> {e}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto flex items-start gap-2 border-t border-ink-100 bg-brand-50/50 p-3">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        <p className="text-xs font-semibold leading-relaxed text-brand-900">{i.action}</p>
      </div>
    </Card>
  );
}

function catLabel(id: string) {
  return (
    {
      sales: "Sales",
      menu: "Menu & Dishes",
      cost: "Cost & Margin",
      customers: "Customers",
      marketing: "Marketing",
      reviews: "Reviews",
      operations: "Operations",
    }[id] ?? id
  );
}