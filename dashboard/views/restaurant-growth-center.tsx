"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { formatNepaliRupees } from "@/lib/utils";
import {
  TrendingUp, Users, UtensilsCrossed, Percent, Megaphone, Star, Settings2,
  Lightbulb, Bookmark, BookmarkCheck, X, Send, Sparkles, RotateCcw,
} from "lucide-react";

interface GrowthData {
  sections: { id: string; label: string; emoji: string; desc: string }[];
  opportunities: any[];
  dismissedOpportunities: any[];
  saved: string[];
  dismissed: string[];
  campaigns: string[];
  generatedAt: string;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sales: TrendingUp,
  customers: Users,
  menu: UtensilsCrossed,
  foodcost: Percent,
  marketing: Megaphone,
  reviews: Star,
  operations: Settings2,
};

const TONES: Record<string, string> = {
  sales: "bg-emerald-50 text-emerald-700 border-emerald-200",
  customers: "bg-sky-50 text-sky-700 border-sky-200",
  menu: "bg-amber-50 text-amber-700 border-amber-200",
  foodcost: "bg-rose-50 text-rose-700 border-rose-200",
  marketing: "bg-violet-50 text-violet-700 border-violet-200",
  reviews: "bg-yellow-50 text-yellow-700 border-yellow-200",
  operations: "bg-slate-100 text-slate-700 border-slate-200",
};

const PRIORITY_TONE: Record<string, "danger" | "warning" | "neutral"> = { high: "danger", medium: "warning", low: "neutral" };

function useGrowth(rid: string) {
  const [data, setData] = React.useState<GrowthData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    apiFetch<GrowthData>(`restaurant/growth?restaurantId=${rid}`)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [rid, tick]);
  return { data, loading, reload: () => setTick((t) => t + 1) };
}

export function GrowthCenterSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const { data, loading, reload } = useGrowth(rid);
  const [tab, setTab] = React.useState("all");
  const [showSaved, setShowSaved] = React.useState(false);
  const [showDismissed, setShowDismissed] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);

  const sections = data?.sections ?? [];
  const opps = data?.opportunities ?? [];
  const saved = new Set(data?.saved ?? []);
  const campaigns = new Set(data?.campaigns ?? []);

  const sectionCount = (id: string) => opps.filter((o) => o.section === id).length;
  const totalImpact = opps.reduce((a, o) => a + (o.impact ?? 0), 0);
  const highCount = opps.filter((o) => o.priority === "high").length;

  const act = async (id: string, action: string) => {
    if (busy) return;
    setBusy(id);
    try {
      await apiFetch("restaurant/growth/action", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, opportunityId: id, action }),
      });
      if (action === "campaign") push("Campaign launched — check your Marketing tab.");
      else if (action === "save") push("Opportunity saved.");
      else if (action === "unsave") push("Removed from saved.");
      else if (action === "dismiss") push("Opportunity dismissed.");
      else if (action === "restore") push("Opportunity restored.");
      reload();
    } catch (e) {
      push((e as Error).message ?? "Action failed.", "error");
    } finally {
      setBusy(null);
    }
  };

  let filtered = opps;
  if (showSaved) filtered = filtered.filter((o) => saved.has(o.id));
  else if (showDismissed) filtered = [];
  else if (tab !== "all") filtered = filtered.filter((o) => o.section === tab);

  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Grow your restaurant</h2>
        <p className="mt-0.5 text-xs text-ink-400">Actionable opportunities computed from your live orders, menu, cost and reviews. Launch, save or dismiss any lead.</p>
      </div>

      {loading && !data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium text-ink-500">Open opportunities</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink-900">{opps.length}</p>
              <p className="mt-0.5 text-xs text-ink-400">{sections.length} growth areas scanned</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-ink-500">High priority</p>
              <p className="mt-1 font-display text-2xl font-bold text-danger">{highCount}</p>
              <p className="mt-0.5 text-xs text-ink-400">act on these first</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-ink-500">Estimated monthly impact</p>
              <p className="mt-1 font-display text-2xl font-bold text-success">{formatNepaliRupees(totalImpact)}</p>
              <p className="mt-0.5 text-xs text-ink-400">if every lead converts</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-ink-500">Saved</p>
              <p className="mt-1 font-display text-2xl font-bold text-brand-700">{data?.saved?.length ?? 0}</p>
              <p className="mt-0.5 text-xs text-ink-400">{data?.dismissed?.length ?? 0} dismissed · {campaigns.size} campaigns launched</p>
            </Card>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button onClick={() => { setTab("all"); setShowSaved(false); setShowDismissed(false); }} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${tab === "all" && !showSaved && !showDismissed ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}>
              All ({opps.length})
            </button>
            {sections.map((s) => (
              <button key={s.id} onClick={() => { setTab(s.id); setShowSaved(false); setShowDismissed(false); }} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${tab === s.id && !showSaved && !showDismissed ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}>
                {s.emoji} {s.label} ({sectionCount(s.id)})
              </button>
            ))}
            <span className="mx-1 h-5 w-px bg-ink-200" />
            <button onClick={() => { setShowSaved(true); setShowDismissed(false); }} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${showSaved ? "bg-brand-700 text-white" : "bg-brand-50 text-brand-700 hover:bg-brand-100"}`}>
              <Bookmark className="mr-1 inline h-3.5 w-3.5" />Saved ({data?.saved?.length ?? 0})
            </button>
            <button onClick={() => { setShowDismissed(true); setShowSaved(false); }} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${showDismissed ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}>
              <X className="mr-1 inline h-3.5 w-3.5" />Dismissed ({data?.dismissed?.length ?? 0})
            </button>
          </div>

          {showDismissed && (
            <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              Dismissed opportunities are hidden from your feed until you restore them. Restore if you change your mind.
            </p>
          )}

          {showSaved && data?.saved?.length === 0 && (
            <Card className="p-10 text-center">
              <Bookmark className="mx-auto mb-2 h-8 w-8 text-ink-300" />
              <p className="text-sm font-semibold text-ink-700">Nothing saved yet</p>
              <p className="mt-1 text-xs text-ink-400">Press the bookmark on any opportunity to file it here.</p>
            </Card>
          )}

          {filtered.length === 0 && !showSaved && !showDismissed && (
            <Card className="p-10 text-center">
              <Sparkles className="mx-auto mb-2 h-8 w-8 text-brand-300" />
              <p className="text-sm font-semibold text-ink-700">No opportunities in this area right now</p>
              <p className="mt-1 text-xs text-ink-400">Your numbers look healthy here. Check another growth area.</p>
            </Card>
          )}

          {filtered.length === 0 && (showSaved || showDismissed) && showDismissed && data?.dismissed?.length === 0 && (
            <Card className="p-10 text-center">
              <X className="mx-auto mb-2 h-8 w-8 text-ink-300" />
              <p className="text-sm font-semibold text-ink-700">Nothing dismissed</p>
              <p className="mt-1 text-xs text-ink-400">Opportunities you dismiss will appear here for recovery.</p>
            </Card>
          )}

          {showDismissed && (
            <div className="grid gap-4 lg:grid-cols-2">
              {data?.dismissedOpportunities?.map((opp) => (
                <div key={opp.id} className="rounded-2xl border border-dashed border-ink-200 bg-ink-50/40 p-4 opacity-80">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">{sectionLabel(opp.section)}</Badge>
                    <button onClick={() => act(opp.id, "restore")} className="inline-flex items-center gap-1 rounded-lg border border-ink-200 bg-white px-2.5 py-1 text-xs font-bold text-ink-600 hover:bg-ink-100">
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </button>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-ink-800">{opp.title}</p>
                  {opp.campaign && <p className="mt-1 text-xs text-ink-500">Had campaign "{opp.campaign.name}"</p>}
                </div>
              ))}
            </div>
          )}

          {!showDismissed && (
            <div className="grid gap-4 lg:grid-cols-2">
              {filtered.map((opp) => (
                <OpportunityCard key={opp.id} opp={opp} rid={rid} saved={saved.has(opp.id)} launched={campaigns.has(opp.id)} busy={busy === opp.id} onAct={act} section={sectionLabel(opp.section)} />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );

  function sectionLabel(id: string) {
    return sections.find((s) => s.id === id)?.label ?? id;
  }
}

function OpportunityCard({ opp, rid, saved, launched, busy, onAct, section }: { opp: any; rid: string; saved: boolean; launched: boolean; busy: boolean; onAct: (id: string, action: string) => void; section: string }) {
  const Icon = ICONS[opp.section] ?? Sparkles;
  const tone = TONES[opp.section] ?? "bg-ink-100 text-ink-700 border-ink-200";
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-ink-100 p-4 pb-3">
        <div className="flex items-center gap-2">
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl border ${tone}`}>
            <Icon className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-400">{section}</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Badge tone={PRIORITY_TONE[opp.priority] ?? "neutral"}>{opp.priority} priority</Badge>
              <span className="text-[11px] font-semibold text-ink-400">{opp.confidence}% confident</span>
            </div>
          </div>
        </div>
        <span className="rounded-lg bg-green-50 px-2 py-1 text-[11px] font-bold text-success">
          +{formatNepaliRupees(opp.impact ?? 0)}/mo
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="font-display text-base font-bold leading-snug text-ink-900">{opp.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink-600">{opp.summary}</p>
        </div>

        {opp.traits?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {opp.traits.map((t: string) => (
              <span key={t} className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800">{t}</span>
            ))}
          </div>
        )}

        {opp.experiment && (
          <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">
              <Lightbulb className="h-3.5 w-3.5" /> Possible experiment
            </p>
            <p className="mt-1 text-sm font-bold text-brand-900">{opp.experiment.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-brand-800/80">{opp.experiment.detail}</p>
          </div>
        )}

        {opp.evidence?.length > 0 && (
          <ul className="space-y-1">
            {opp.evidence.filter(Boolean).map((e: string) => (
              <li key={e} className="flex items-center gap-1.5 text-xs text-ink-500">
                <span className="h-1 w-1 rounded-full bg-ink-300" /> {e}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-ink-100 p-3">
        {opp.campaign ? (
          <button
            disabled={busy}
            onClick={() => onAct(opp.id, "campaign")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${launched ? "bg-green-100 text-green-800" : "bg-ink-900 text-white hover:bg-ink-800 disabled:opacity-50"}`}
          >
            <Send className="h-3.5 w-3.5" /> {launched ? "Campaign launched" : `Create campaign · ${opp.campaign.name}`}
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-ink-400">No blast — fix in the store first</span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => onAct(opp.id, saved ? "unsave" : "save")} className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition ${saved ? "bg-brand-100 text-brand-800" : "border border-ink-200 text-ink-600 hover:bg-ink-50"}`}>
            {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />} {saved ? "Saved" : "Save"}
          </button>
          <button onClick={() => onAct(opp.id, "dismiss")} className="inline-flex h-8 items-center gap-1 rounded-lg border border-ink-200 px-2.5 text-xs font-bold text-ink-400 hover:bg-ink-50 hover:text-ink-600">
            <X className="h-3.5 w-3.5" /> Dismiss
          </button>
        </div>
      </div>
    </Card>
  );
}