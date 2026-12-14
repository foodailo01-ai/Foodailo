"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { AreaChart } from "@/components/ui/charts";
import { cn, formatNepaliRupees, formatNumber, timeAgo } from "@/lib/utils";
import { AlertTriangle, Trash2, TrendingDown, Scale, Target, Recycle } from "lucide-react";

interface WastageData {
  kpis: { cost30d: number; count30d: number; lossPct: number; gmv30d: number; reducible: number; projectedAnnual: number };
  trend: { label: string; value: number }[];
  byReason: { label: string; value: number }[];
  top: { name: string; cost: number }[];
  recent: any[];
  ingredients: any[];
}

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const load = React.useCallback(() => {
    let alive = true;
    setLoading(true);
    apiFetch<T>(path)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [path]);
  React.useEffect(() => load(), [load]);
  React.useEffect(() => {
    const h = () => load();
    window.addEventListener("foodailo:refresh", h);
    return () => window.removeEventListener("foodailo:refresh", h);
  }, [load]);
  return { data, loading, load };
}

export function WastageSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const { data, loading } = useFetch<WastageData>(`restaurant/wastage?restaurantId=${rid}`, `wst-${rid}`);
  const [modal, setModal] = React.useState(false);
  const k = data?.kpis;
  const maxReason = Math.max(...(data?.byReason?.map((x) => x.value) ?? []), 1);

  return (
    <>
      <SectionHeader title="Wastage control" sub="Track what leaves the kitchen without a sale — every write-off hits your food cost" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Wastage cost (30d)" value={formatNepaliRupees(k?.cost30d ?? 0)} hint={`${k?.count30d ?? 0} write-off entries`} icon={<Trash2 className="h-4 w-4" />} tone={k && k.cost30d > 4000 ? "danger" : "neutral"} />
            <StatCard label="Waste as % of GMV" value={k ? `${k.lossPct}%` : "—"} hint={`GMV ${formatNepaliRupees(k?.gmv30d ?? 0, { compact: true })} · target < 3%`} icon={<Target className="h-4 w-4" />} tone={k && k.lossPct >= 3 ? "danger" : "ok"} />
            <StatCard label="Projected annual" value={k ? formatNepaliRupees(k.projectedAnnual) : "—"} hint="if current run-rate holds" icon={<TrendingDown className="h-4 w-4" />} />
            <StatCard label="Reducible waste" value={k ? formatNepaliRupees(k.reducible) : "—"} hint="~40% typically preventable" icon={<Recycle className="h-4 w-4" />} accent />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Wasted value (14 days)</CardTitle>
                  <CardDescription>Cost of ingredients logged as waste</CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={() => setModal(true)}><Trash2 className="h-4 w-4" /> Log wastage</Button>
              </CardHeader>
              <CardContent><AreaChart data={data?.trend ?? []} valuePrefix="Rs " /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>By reason</CardTitle><CardDescription>Quantity written off by cause</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                {(data?.byReason ?? []).map((r) => (
                  <div key={r.label}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-medium text-ink-800">{r.label}</span>
                      <span className="text-xs text-ink-400">{r.value}{r.label === "Burnt batch" || r.label === "Spoilage" ? " (qty)" : " units"}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${(r.value / maxReason) * 100}%` }} />
                    </div>
                  </div>
                ))}
                {(data?.byReason ?? []).length === 0 && <p className="py-8 text-center text-sm text-ink-400">Nothing logged yet — keep it that way.</p>}
              </CardContent>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Top wasted ingredients</CardTitle><CardDescription>By written-off value (30d)</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                {(data?.top ?? []).map((t, i) => (
                  <div key={t.name} className="flex items-center justify-between text-sm">
                    <span className="text-ink-700">{i + 1}. {t.name}</span>
                    <span className="font-semibold text-danger">{formatNepaliRupees(t.cost)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recent write-offs</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                {(data?.recent ?? []).slice(0, 8).map((t, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-ink-50/60 px-3 py-2">
                    <span className="text-ink-700">{t.ingredientName} <span className="text-xs text-ink-400">−{t.qty}{t.unit ?? ""}</span></span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs text-ink-400">{timeAgo(t.at)}</span>
                      <span className="font-semibold text-danger">{formatNepaliRupees(t.cost ?? 0)}</span>
                    </span>
                  </div>
                ))}
                {!loading && (data?.recent ?? []).length === 0 && <p className="py-6 text-center text-sm text-ink-400">No write-offs logged.</p>}
              </CardContent>
            </Card>
          </div>

          <p className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Wastage is logged per ingredient and automatically removed from stock, so every write-off keeps your food-cost % honest. Demo data is shared across branches.
          </p>

          <WasteModal open={modal} onClose={() => setModal(false)} rid={rid} data={data} push={push} />
        </>
      )}
    </>
  );
}

function WasteModal({ open, onClose, rid, data, push }: { open: boolean; onClose: () => void; rid: string; data: WastageData | null; push: (m: string, k?: "error") => void }) {
  const [ingredientId, setIngredientId] = React.useState("");
  const [qty, setQty] = React.useState(1);
  const [reason, setReason] = React.useState("Daily waste");
  const ingr = data?.ingredients ?? [];
  const ing = ingr.find((i) => i.id === ingredientId);

  React.useEffect(() => {
    if (open && ingr.length) setIngredientId((x) => x || ingr[0].id);
  }, [open, ingr]);

  const save = () => {
    if (!ingredientId || qty <= 0) return push("Pick an ingredient and quantity.", "error");
    apiFetch<{ cost: number }>("restaurant/wastage", { method: "POST", body: JSON.stringify({ restaurantId: rid, ingredientId, qty, reason }) })
      .then((r) => {
        push(`Wastage logged — Rs. ${r.cost} written off.`);
        window.dispatchEvent(new Event("foodailo:refresh"));
        onClose();
      })
      .catch(() => push("Could not log wastage.", "error"));
  };

  return (
    <Modal open={open} onClose={onClose} title="Log wastage" size="sm" footer={
      <div className="flex w-full items-center justify-between gap-3">
        <p className="text-sm text-ink-500">Cost today: <b className="text-danger">{formatNepaliRupees(Math.round(qty * (ing?.purchasePrice ?? 0)))}</b></p>
        <button onClick={save} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Log waste</button>
      </div>
    }>
      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Ingredient</label>
          <select value={ingredientId} onChange={(e) => setIngredientId(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {ingr.map((x) => (
              <option key={x.id} value={x.id}>{x.name} · stock {x.stock}{x.unit}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Quantity ({ing?.unit})</label>
          <input type="number" min={0} step={0.5} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Reason</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {["Daily waste", "Spoilage", "Burnt batch", "Expired stock", "Staff meals", "Dropage"].map((r2) => (
              <option key={r2} value={r2}>{r2}</option>
            ))}
          </select>
        </div>
        <p className="text-xs text-ink-400"><Scale className="mr-1 inline h-3.5 w-3.5" /> This leaves your stock ledger, so food cost stays honest.</p>
      </div>
    </Modal>
  );
}

function StatCard({ label, value, hint, icon, tone, accent }: { label: string; value: string; hint: string; icon: React.ReactNode; tone?: "ok" | "danger" | "neutral"; accent?: boolean }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          accent ? "bg-brand-50 text-brand-600" : tone === "danger" ? "bg-red-50 text-danger" : tone === "ok" ? "bg-green-50 text-green-700" : "bg-ink-50 text-ink-500",
        )}>{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
      <p className="mt-0.5 text-xs text-ink-400">{sub}</p>
    </div>
  );
}