"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { AreaChart, BarChart } from "@/components/ui/charts";
import { Skeleton } from "@/components/ui/misc";
import { formatNepaliRupees, formatNumber } from "@/lib/utils";
import { TrendingUp, ShoppingBag, Receipt, Users, AlertTriangle } from "lucide-react";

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

export function AnalyticsSection({ rid }: { rid: string }) {
  const { data, loading } = useFetch<{ kpis: any; stats: any; delivery: any }>(`restaurant/stats?restaurantId=${rid}`, `an-${rid}`);
  const s = data?.stats;
  const weeklyRevenue = (s?.salesTrend ?? []).reduce((a: number, p: { value: number }) => a + p.value, 0);
  const retention = s?.customerRetention ?? [];

  return (
    <>
      <SectionHeader title="Analytics" sub="Sales, demand, customers and reliability — 14 day window" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Revenue (14d)", value: formatNepaliRupees(weeklyRevenue, { compact: true }), hint: `${formatNumber(data?.kpis?.todayOrders ?? 0)} orders today`, icon: <TrendingUp className="h-4 w-4" />, accent: true },
            { label: "Avg order value", value: formatNepaliRupees(data?.kpis?.avgOrderValue ?? 0), hint: `GMV ${formatNepaliRupees(data?.kpis?.gmv ?? 0, { compact: true })}`, icon: <ShoppingBag className="h-4 w-4" /> },
            { label: "Peak hour", value: (s?.hourDistribution ?? []).sort((a: any, b: any) => b.value - a.value)[0]?.label ?? "—", hint: "when customers order most", icon: <Users className="h-4 w-4" /> },
            { label: "Cancellation", value: `${(data?.delivery?.cancellationRate ?? 0).toFixed(1)}%`, hint: `failed ${(data?.delivery?.failedRate ?? 0).toFixed(1)}%`, icon: <AlertTriangle className="h-4 w-4" /> },
          ]} />

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Revenue trend</CardTitle><CardDescription>Per day, last 14 days</CardDescription></CardHeader>
              <CardContent><AreaChart data={s?.salesTrend ?? []} valuePrefix="Rs " /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Orders per hour</CardTitle><CardDescription>Plan staffing around demand</CardDescription></CardHeader>
              <CardContent><BarChart data={s?.hourDistribution ?? []} height={220} /></CardContent>
            </Card>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader><CardTitle>Top products</CardTitle><CardDescription>Best sellers by qty</CardDescription></CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {(s?.topProducts ?? []).slice(0, 6).map((p: any, i: number) => (
                  <div key={p.name} className="flex items-center justify-between">
                    <span className="text-ink-700">{i + 1}. {p.name}</span>
                    <span className="text-xs text-ink-400">{p.qty} sold · {formatNepaliRupees(p.revenue, { compact: true })}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Slow movers</CardTitle><CardDescription>Candidates for bundling or removal</CardDescription></CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {(s?.slowProducts ?? []).slice(0, 6).map((p: any, i: number) => (
                  <div key={p.name} className="flex items-center justify-between">
                    <span className="text-ink-700">{i + 1}. {p.name}</span>
                    <span className="text-xs text-ink-400">{p.qty} sold (14d)</span>
                  </div>
                ))}
                {(s?.slowProducts ?? []).length === 0 && <p className="py-6 text-center text-sm text-ink-400">No slow movers. Sale is healthy.</p>}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Customer retention</CardTitle><CardDescription>Repeat behaviour</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                {(retention ?? []).map((r: any) => (
                  <div key={r.label}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-ink-700">{r.label}</span>
                      <span className="text-xs text-ink-400">{r.value}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, r.value)}%` }} />
                    </div>
                  </div>
                ))}
                {retention.length === 0 && <p className="py-6 text-center text-sm text-ink-400">No retention data yet.</p>}
              </CardContent>
            </Card>
          </div>

          <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50/40 p-4 text-sm text-ink-600">
            <span className="font-bold text-ink-900"><Receipt className="mr-1.5 inline h-4 w-4 text-brand-600" />Smarter operations:</span> staff the peak hour first, promote slow movers as add-ons, and keep cancellation below 3% by confirming pending orders fast.
          </div>
        </>
      )}
    </>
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