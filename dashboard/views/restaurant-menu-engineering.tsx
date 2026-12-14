"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton, Progress } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/table";
import { formatNepaliRupees } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface MenuEngData {
  items: any[];
  kpis: { avgFoodCostPct: number; avgMargin: number; healthyCount: number; attentionCount: number; criticalCount: number };
  targetDefault: number;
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

export function MenuEngineeringSection({ rid }: { rid: string }) {
  const { data, loading } = useFetch<MenuEngData>(`restaurant/foodcost?restaurantId=${rid}`, `eng-${rid}`);
  const [sortKey, setSortKey] = React.useState<"margin" | "foodCostPct" | "price">("margin");
  const items = data?.items ?? [];
  const k = data?.kpis;
  const best = Math.max(1, ...items.map((i) => i.margin));
  const bestPct = Math.max(1, ...items.map((i) => i.foodCostPct));

  const sorted = [...items].sort((a, b) => (sortKey === "price" ? b.price - a.price : sortKey === "foodCostPct" ? a.foodCostPct - b.foodCostPct : b.margin - a.margin));

  const star = (it: any) => {
    const lowCost = it.foodCostPct <= (data?.targetDefault ?? 38);
    const hot = it.margin >= best * 0.5;
    if (lowCost && hot) return { s: "A", label: "Stars", cls: "bg-green-50 text-green-700", advice: "Protect price & availability" };
    if (!lowCost && hot) return { s: "Price", label: "Pricing", cls: "bg-amber-50 text-amber-700", advice: "Reprice or cut cost (re-portion/swap supplier)" };
    if (lowCost && !hot) return { s: "Traction", label: "Traction", cls: "bg-sky-50 text-sky-700", advice: "Promote, bundle, add to combos" };
    return { s: "D", label: "Retire", cls: "bg-red-50 text-danger", advice: "Reformat or remove from menu" };
  };

  const cols: Column<any>[] = [
    { key: "name", header: "Item", cell: (m) => <span className="font-semibold text-ink-900">{m.emoji} {m.name}</span> },
    { key: "price", header: "Price", cell: (m) => <span>{formatNepaliRupees(m.price)}</span>, align: "right" },
    { key: "cost", header: "Food cost", cell: (m) => <span className="text-ink-600">{formatNepaliRupees(m.totalCost)} ({m.foodCostPct}%)</span>, hideBelow: "md" },
    { key: "margin", header: "Margin", cell: (m) => <span className="font-semibold">{formatNepaliRupees(m.margin)}</span>, align: "right" },
    { key: "status", header: "Class", cell: (m) => {
        const st = star(m);
        return <Badge tone={st.s === "A" ? "success" : st.s === "D" ? "danger" : st.s === "Price" ? "warning" : "info"}>{st.s} · {st.label}</Badge>;
      } },
    { key: "advice", header: "Move", cell: (m) => <span className="text-xs text-ink-400" suppressHydrationWarning>{star(m).advice}</span>, hideBelow: "lg" },
  ];

  return (
    <>
      <SectionHeader title="Menu engineering" sub="Polygon matrix — stack margin against food cost to decide each item's move" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Avg food cost" value={`${k?.avgFoodCostPct ?? "—"}%`} hint={`target ${data?.targetDefault ?? 38}%`} ok={(k?.avgFoodCostPct ?? 99) <= (data?.targetDefault ?? 38)} />
            <Stat label="Avg margin" value={formatNepaliRupees(k?.avgMargin ?? 0)} hint="per dish" />
            <Stat label="Healthy" value={`${k?.healthyCount ?? 0}`} hint={`${k?.attentionCount ?? 0} attention · ${k?.criticalCount ?? 0} critical`} ok />
            <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
              <p className="text-xs font-medium text-brand-700">Leadership board</p>
              <div className="mt-1 space-y-1 text-xs text-ink-500">
                <p className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-green-600" /> Top margin: {items.length ? items.sort((a, b) => b.margin - a.margin)[0].name : "—"}</p>
                <p className="flex items-center gap-1"><TrendingDown className="h-3.5 w-3.5 text-danger" /> Priciest plate: {items.length ? [...items].sort((a, b) => b.foodCostPct - a.foodCostPct)[0].name : "—"}</p>
              </div>
            </div>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Item matrix</CardTitle>
                <CardDescription>Sort to see worst margin or worst cost first</CardDescription>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-ink-50 p-1">
                {(["margin", "foodCostPct", "price"] as const).map((s) => (
                  <button key={s} onClick={() => setSortKey(s)} className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize transition ${sortKey === s ? "bg-ink-900 text-white" : "text-ink-500"}`}>{s === "foodCostPct" ? "Cost" : s === "price" ? "Price" : "Margin"}</button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={cols} rows={sorted} loading={loading} empty="No menu items." />
              <div className="p-4">
                <p className="mb-1 text-xs font-semibold text-ink-500">Kitchen cost health</p>
                <Progress value={Math.min(100, (k?.avgFoodCostPct ?? 0) / ((data?.targetDefault ?? 38) * 1.4) * 100)} barClassName={(k?.avgFoodCostPct ?? 0) > 38 ? "bg-danger" : "bg-success"} />
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}

function Stat({ label, value, hint, ok }: { label: string; value: string; hint?: string; ok?: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className={`mt-1 font-display text-xl font-bold ${ok === false ? "text-danger" : "text-ink-900"}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-400">{hint}</p>}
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