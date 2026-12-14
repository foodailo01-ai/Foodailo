"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatNepaliRupees, timeAgo } from "@/lib/utils";
import { Star, Gift, Users, Repeat, Plus } from "lucide-react";

interface LoyaltySectionData {
  data: any;
  levels: any[];
  customers: any[];
}

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    apiFetch<T>(path)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [path, key]);
  return { data, loading };
}

export function LoyaltySection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [bonusReload, setBonusReload] = React.useState(0);
  const [showAward, setShowAward] = React.useState(false);
  const { data: mkt, loading: mLoading } = useFetch<{ loyaltyLevels: any[]; stats: any }>(`restaurant/marketing?restaurantId=${rid}`, `loy-${rid}`);
  const { data: cust, loading: cLoading } = useFetch<{ customers: any[]; stats: any }>(`restaurant/customers?restaurantId=${rid}`, `loy-c-${rid}`);
  const { data: loy } = useFetch<{ bonuses: any[] }>(`restaurant/loyalty?restaurantId=${rid}`, `loy-b-${rid}-${bonusReload}`);
  const levels = [...(mkt?.loyaltyLevels ?? [])].sort((a, b) => a.minPoints - b.minPoints);
  const customers = cust?.customers ?? [];
  const top = [...customers].sort((a, b) => (b.points ?? 0) - (a.points ?? 0)).slice(0, 8);
  const bonuses = loy?.bonuses ?? [];

  const cols: Column<any>[] = [
    { key: "name", header: "Member", cell: (c) => <span className="font-semibold text-ink-900">{c.name}</span> },
    { key: "tier", header: "Tier", cell: (c) => {
        const tier = levels.filter((l) => l.minPoints <= (c.points ?? 0)).pop()?.name ?? "Member";
        return <Badge tone={tier.includes("Gold") ? "warning" : tier.includes("Premium") ? "brand" : "neutral"}>{tier}</Badge>;
      } },
    { key: "orders", header: "Orders", cell: (c) => c.orderCount ?? c.orders ?? 0, align: "center" },
    { key: "spend", header: "Spend", cell: (c) => formatNepaliRupees(c.spend ?? c.totalSpend ?? 0, { compact: true }), align: "right" },
    { key: "points", header: "Points", cell: (c) => <span className="font-bold text-brand-700">{c.points ?? 0}</span>, align: "right" },
    { key: "repeat", header: "Repeat", cell: (c) => `${c.repeatRate ?? Math.round((c.orders ?? 1) > 1 ? 70 : 30)}%`, hideBelow: "md" },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Loyalty program</h2>
          <p className="mt-0.5 text-xs text-ink-400">Points, tiers and repeat behaviour — turn one-time customers into regulars</p>
        </div>
        <button onClick={() => setShowAward(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Plus className="h-4 w-4" /> Award points
        </button>
      </div>
      {mLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Members", value: String(customers.length), hint: `${(mkt?.stats?.customers ?? 0)} on record`, icon: <Users className="h-4 w-4" />, accent: true },
            { label: "Repeat customers", value: String(mkt?.stats?.repeatCustomers ?? 0), hint: "ordered more than once", icon: <Repeat className="h-4 w-4" /> },
            { label: "Tiers", value: String(levels.length), hint: levels.map((l) => l.name).join(" · "), icon: <Gift className="h-4 w-4" /> },
            { label: "Top member points", value: String(top[0]?.points ?? 0), hint: top[0]?.name ?? "—", icon: <Star className="h-4 w-4" /> },
          ]} />

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader><CardTitle>Reward tiers</CardTitle><CardDescription>Earn 1 pt per Rs. 10 — unlocks at thresholds</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                {levels.map((l, i) => (
                  <div key={l.id ?? l.name} className="rounded-xl border border-ink-100 p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-ink-900">{l.name}</span>
                      <Badge tone={i >= levels.length - 2 ? "brand" : "neutral"}>{l.minPoints} pts</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-500">{(l.benefit != null && String(l.benefit).trim()) || "Rewards unlock at this tier"}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Top members</CardTitle><CardDescription>Reward churn-proof regulars</CardDescription></CardHeader>
              <CardContent className="p-0">
                <DataTable columns={cols} rows={top} loading={cLoading} empty="No loyalty members yet." />
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3">
                <p className="text-sm font-semibold text-ink-900">Recent point awards</p>
                {bonuses.length > 0 && <Badge tone="info">{bonuses.length}</Badge>}
              </div>
              {bonuses.length === 0 ? (
                <p className="p-5 text-center text-xs text-ink-400">No bonus points awarded yet — reward your regulars above.</p>
              ) : (
                <div className="divide-y divide-ink-100">
                  {bonuses.slice(0, 5).map((b) => (
                    <div key={b.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Star className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{b.customerName}</p>
                        <p className="mt-0.5 text-[11px] text-ink-400">{b.note} · {timeAgo(b.at)}</p>
                      </div>
                      <span className="shrink-0 font-bold text-brand-700">+{b.points} pts</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <AwardPointsModal open={showAward} onClose={() => setShowAward(false)} rid={rid} onSaved={() => { setShowAward(false); setBonusReload((n) => n + 1); }} push={push} />

          <AwardPointsModal open={showAward} onClose={() => setShowAward(false)} rid={rid} onSaved={() => { setShowAward(false); setBonusReload((n) => n + 1); }} push={push} />

          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Program rules and redeem discounts are managed in Foodailo Admin → Loyalty. Changes here reflect to every member wallet instantly.
          </p>
        </>
      )}

      <AwardPointsModal open={showAward} onClose={() => setShowAward(false)} rid={rid} onSaved={() => { setShowAward(false); setBonusReload((n) => n + 1); }} push={push} />
    </>
  );
}

function AwardPointsModal({ open, onClose, rid, onSaved, push }: { open: boolean; onClose: () => void; rid: string; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [name, setName] = React.useState("");
  const [points, setPoints] = React.useState("");
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const save = () => {
    if (!name.trim()) return push("Customer name is required.", "error");
    const pts = Number(points);
    if (!pts || pts <= 0 || pts > 10000) return push("Enter a points amount (1–10,000).", "error");
    setSaving(true);
    apiFetch("restaurant/loyalty/points", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, customerName: name.trim(), points: pts, note: note.trim() ? `Note: ${note.trim()}` : "Bonus award" }),
    })
      .then(() => { push(`${pts} pts awarded to ${name.trim()}.`); setName(""); setPoints(""); setNote(""); onSaved(); })
      .catch(() => push("Could not award points.", "error"))
      .finally(() => setSaving(false));
  };

  return (
    <Modal open={open} onClose={onClose} title="Award bonus points" size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={save} disabled={saving} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            {saving ? "Awarding…" : "Award points"}
          </button>
        </div>
      }>
      <div className="grid gap-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Customer</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sujana Thapa" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Points</label>
          <input type="number" min={1} max={10000} value={points} onChange={(e) => setPoints(e.target.value)} placeholder="500" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Note (optional)</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Birthday treat" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
      </div>
    </Modal>
  );
}