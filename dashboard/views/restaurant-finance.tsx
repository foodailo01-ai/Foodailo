"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton, Progress } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { cn, formatNepaliRupees } from "@/lib/utils";
import { Receipt, TrendingUp, Wallet, Truck, Landmark, ArrowRight, PiggyBank } from "lucide-react";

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
    return () => {
      alive = false;
    };
  }, [path, key]);
  return { data, loading };
}

export function FinanceSection({ rid, onOpen }: { rid: string; onOpen: (s: string) => void }) {
  const { data, loading } = useFetch<{ finance: any; pnl: any }>(`restaurant/finance?restaurantId=${rid}`, `fin-${rid}`);
  const { data: st } = useFetch<{ settlements: any[]; summary: any }>(`restaurant/settlements?restaurantId=${rid}`, `fin-set-${rid}`);
  const f = data?.finance;
  const pnl = data?.pnl;
  const open = (st?.settlements ?? []).find((s) => s.status !== "PAID");
  const sum = st?.summary;
  const foodCostTone = (pnl?.foodCostPct ?? 0) > 38 ? "bg-red-50 text-danger" : (pnl?.foodCostPct ?? 0) > 32 ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700";

  return (
    <>
      <SectionHeader title="Profitability & settlements" sub="Your revenue split, Foodailo commission, weekly payouts and profit picture" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Restaurant revenue", value: formatNepaliRupees(pnl?.gmv ?? 0, { compact: true }), hint: `${f?.totalOrders ?? 0} orders lifetime`, icon: <Receipt className="h-4 w-4" />, accent: true },
            { label: "Commission (10%)", value: formatNepaliRupees(f?.commissionEarned ?? 0, { compact: true }), hint: "Foodailo platform fee", icon: <TrendingUp className="h-4 w-4" /> },
            { label: "Pending payout", value: formatNepaliRupees(f?.pendingPayout ?? 0, { compact: true }), hint: "held for settlement cycle", icon: <Wallet className="h-4 w-4" /> },
            { label: "Revenue (7 days)", value: formatNepaliRupees(pnl?.revenue7d ?? 0, { compact: true }), hint: `Delivery revenue ${formatNepaliRupees(f?.deliveryRevenue ?? 0, { compact: true })}`, icon: <Truck className="h-4 w-4" /> },
          ]} />

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader><CardTitle>Profit & loss view</CardTitle><CardDescription>Where the money goes at today's run-rate</CardDescription></CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                <Line label="GMV (orders + fees)" value={formatNepaliRupees(pnl?.gmv ?? 0)} />
                <Line label="Food cost" value={`${pnl?.foodCostPct ?? "—"}%`} node={<span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-bold", foodCostTone)}>{pnl?.foodCostPct ?? "—"}%</span>} />
                <Line label="Wastage (30d)" value={`− ${formatNepaliRupees(pnl?.wastageCost ?? 0)}`} muted />
                <Line label="Delivery fees earned" value={`+ ${formatNepaliRupees(pnl?.deliveryFees ?? 0)}`} muted />
                <Line label="GST collected (5%)" value={`+ ${formatNepaliRupees(pnl?.taxCollected ?? 0)}`} muted />
                <Line label="Foodailo commission" value={`− ${formatNepaliRupees(f?.commissionEarned ?? 0)}`} muted />
                <div className="border-t border-ink-100 pt-2.5">
                  <div className="flex items-center justify-between font-semibold text-ink-900">
                    <span className="flex items-center gap-1.5"><PiggyBank className="h-4 w-4 text-brand-600" /> Est. daily profit</span>
                    <span>{formatNepaliRupees(pnl?.estimatedProfit ?? 0)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-400">Gross margin after food cost of goods sold — wastage is a 30-day rolling estimate, labour and rent not included in this demo.</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Next settlement</CardTitle>
                  <CardDescription>Foodailo weekly payout</CardDescription>
                </div>
                <Badge tone={open?.status === "SCHEDULED" ? "info" : "warning"}>{open?.status ?? "—"}</Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {open ? (
                  <>
                    <p className="font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(open.netPayout)}</p>
                    <p className="text-xs text-ink-500">
                      {open.number} · {new Date(open.periodStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}–{new Date(open.periodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · due{" "}
                      {new Date(open.dueOn).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </p>
                    <Progress value={open.status === "PROCESSING" ? 66 : 30} barClassName={open.status === "PROCESSING" ? "bg-amber-500" : undefined} />
                    <div className="space-y-1 text-xs text-ink-500">
                      <p>Orders {open.orderCount} · GMV {formatNepaliRupees(open.gmv, { compact: true })}</p>
                      <p>Commission −{formatNepaliRupees(open.commission, { compact: true })} · Delivery share +{formatNepaliRupees(open.deliveryFeeShare, { compact: true })}</p>
                    </div>
                    <Button size="sm" variant="outline" className="w-full" onClick={() => onOpen("settlements")}>
                      <Landmark className="h-4 w-4" /> Open settlements <ArrowRight className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <p className="py-6 text-center text-xs text-ink-400">No active settlement. Next cycle accumulates automatically.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Payout & fees</CardTitle><CardDescription>Settlement configuration</CardDescription></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <FeeRow label="Commission" value={`${f ? 10 : "—"}%`} />
                <FeeRow label="Settlement cycle" value="Weekly · Monday" />
                <FeeRow label="Payout account" value="Everest Bank ****4723" />
                <FeeRow label="Pending payouts" value={formatNepaliRupees(sum?.openValue ?? 0, { compact: true })} />
                <FeeRow label="Paid to date" value={formatNepaliRupees(sum?.netPaid ?? 0, { compact: true })} />
                <p className="mt-2 rounded-lg bg-brand-50/70 px-3 py-2.5 text-xs text-brand-800">
                  Commission and fee rules live in Foodailo Admin → Finance settings. Adjusting them recomputes every settlement instantly.
                </p>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function Line({ label, value, muted, node }: { label: string; value: string; muted?: boolean; node?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-ink-500">{label}</span>
      {node ?? <span className={cn("font-medium", muted ? "text-ink-600" : "text-ink-900")}>{value}</span>}
    </div>
  );
}

function FeeRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900">{value}</span>
    </div>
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