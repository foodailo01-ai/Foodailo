"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { AreaChart } from "@/components/ui/charts";
import { DataTable, type Column } from "@/components/ui/table";
import { Badge, Skeleton, RatingStars } from "@/components/ui/misc";
import { OrderStatusBadge } from "@/components/ui/status-badge";
import { formatNepaliRupees, formatNumber, timeAgo } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Role } from "@/lib/types";
import { Bike, Star, Wallet as WalletIcon, Receipt, MapPinned, PackageCheck, Bike as Trip, CheckCircle2 } from "lucide-react";

function refreshAll() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("foodailo:refresh"));
}

const RIDER_STEPS: Record<string, { action: string; label: string; icon: React.ReactNode; tone: "brand" | "success" | "info" } | undefined> = {
  RIDER_ASSIGNED: { action: "PICK_UP", label: "Pick up", icon: <PackageCheck className="h-3.5 w-3.5" />, tone: "brand" },
  PICKED_UP: { action: "START_TRIP", label: "Start trip", icon: <Trip className="h-3.5 w-3.5" />, tone: "info" },
  ON_THE_WAY: { action: "COMPLETE", label: "Complete", icon: <CheckCircle2 className="h-3.5 w-3.5" />, tone: "success" },
};

function RiderStepButton({ riderId, order }: { riderId: string; order: any }) {
  const { push } = useToast();
  const step = RIDER_STEPS[order.status];
  const [busy, setBusy] = React.useState(false);
  if (!step) return <span className="text-xs text-ink-300">—</span>;
  const toneCls =
    step.tone === "success"
      ? "bg-green-600 text-white hover:bg-green-500"
      : step.tone === "info"
        ? "bg-sky-600 text-white hover:bg-sky-500"
        : "bg-brand-600 text-white hover:bg-brand-500";
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await apiFetch("rider/orders/status", { method: "POST", body: JSON.stringify({ riderId, orderId: order.id, action: step.action }) });
          push(`${step.label} ${order.id}`);
          refreshAll();
        } catch {
          push("Rider action failed.", "error");
        } finally {
          setBusy(false);
        }
      }}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-40 ${toneCls}`}
    >
      {step.icon}
      {step.label}
    </button>
  );
}

function RiderAcceptButton({ riderId, order }: { riderId: string; order: any }) {
  const { push } = useToast();
  const [busy, setBusy] = React.useState(false);
  const done = (order.events ?? []).some((e: any) => (e.note ?? "").toLowerCase().includes("accepted by rider"));
  if (done) return null;
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await apiFetch("rider/orders/accept", { method: "POST", body: JSON.stringify({ riderId, orderId: order.id }) });
          push(`Accepted ${order.id} — head to ${order.restaurantName}.`);
          refreshAll();
        } catch (e) {
          push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Could not accept delivery.", "error");
        } finally {
          setBusy(false);
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700 transition hover:bg-brand-100 disabled:opacity-40"
    >
      <PackageCheck className="h-3.5 w-3.5" />
      Accept
    </button>
  );
}

function payoutFor(o: any) {
  const km = o.deliveryDistanceKm ?? 3;
  return o.riderPayout ?? Math.max(60, 40 + Math.round(km * 17));
}

function RiderActions({ riderId, order }: { riderId: string; order: any }) {
  if (order.orderType === "DINE_IN" || order.orderType === "TAKEAWAY") return <span className="text-xs text-ink-300">—</span>;
  return (
    <div className="flex items-center gap-1.5">
      <RiderAcceptButton riderId={riderId} order={order} />
      <RiderStepButton riderId={riderId} order={order} />
    </div>
  );
}

const NAV: NavItem[] = [
  { id: "deliveries", label: "Deliveries", icon: <Receipt className="h-4 w-4" /> },
  { id: "wallet", label: "Wallet & earnings", icon: <WalletIcon className="h-4 w-4" /> },
  { id: "rating", label: "Ratings", icon: <Star className="h-4 w-4" /> },
];

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [bump, setBump] = React.useState(0);
  React.useEffect(() => {
    const h = () => setBump((b) => b + 1);
    window.addEventListener("foodailo:refresh", h);
    return () => window.removeEventListener("foodailo:refresh", h);
  }, []);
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
  }, [path, key, bump]);
  return { data, loading };
}

export function RiderDashboard({ role, params }: { role: Role; params: URLSearchParams }) {
  const [section, setSection] = React.useState("overview");
  const riderId = params.get("riderId") ?? "rdr_1";
  const { data } = useFetch<{ rider: any }>(`rider/stats?riderId=${riderId}`, `rdr-${riderId}`);

  const header = (
    <div>
      <h1 className="font-display text-lg font-bold text-ink-900">Rider App</h1>
      <p className="text-xs text-ink-400">{data?.rider?.name ?? "Demo rider"} · Weekly earnings</p>
    </div>
  );

  return (
    <DashboardShell nav={NAV} section={section} onSection={setSection} role={role} header={header}>
      {section === "overview" && <Overview riderId={riderId} />}
      {section === "deliveries" && <Deliveries riderId={riderId} />}
      {section === "wallet" && <Wallet riderId={riderId} />}
      {section === "rating" && <Ratings riderId={riderId} />}
    </DashboardShell>
  );
}

function Overview({ riderId }: { riderId: string }) {
  const { data, loading } = useFetch<{ rider: any; deliveries: any[]; weeklyEarnings: number }>(`rider/stats?riderId=${riderId}`, `rdr-over-${riderId}`);
  const r = data?.rider;
  if (loading || !r) return <Skeleton className="h-64 w-full" />;
  const done = (data?.deliveries ?? []).filter((o) => o.status === "DELIVERED");
  const tips = done.reduce((a, o) => a + ((o as any).tip ?? 0), 0);
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Weekly earnings</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(r.weeklyEarnings ?? data?.weeklyEarnings ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">incl. tips {formatNepaliRupees(tips)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Deliveries</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNumber((data?.deliveries ?? []).length)}</p>
          <p className="mt-1 text-xs text-ink-400">{r.zoneName ?? "Patan, Lalitpur"}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Rating</p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-ink-900">{r.rating ?? 4.8}<RatingStars value={r.rating ?? 4.8} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Vehicle</p>
          <p className="mt-1 flex items-center gap-2 font-display text-xl font-bold text-ink-900"><Bike className="h-5 w-5 text-brand-600" />{r.vehicleType ?? "Bike"}</p>
          <p className="mt-1 text-xs text-ink-400">{r.vehicleNumber ?? "BA 1 PA 1234"}</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Earnings trend</CardTitle><CardDescription>Payout per delivered order (base + per-km)</CardDescription></CardHeader>
          <CardContent>
            <EarningsChart deliveries={data?.deliveries ?? []} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Active delivery</CardTitle><CardDescription>Latest assigned orders</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {(data?.deliveries ?? []).filter((o) => ["RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(o.status)).map((o: any) => (
              <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-ink-100 px-3 py-2.5">
                <div>
                  <p className="font-mono text-xs font-bold text-brand-700">{o.id}</p>
                  <p className="text-sm text-ink-700">{o.restaurantName} → {o.customerName}</p>
                  {o.deliveryEta && <p className="text-[11px] text-ink-400">ETA {new Date(o.deliveryEta).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={o.status} />
                  <RiderActions riderId={riderId} order={o} />
                </div>
              </div>
            ))}
            {!loading && !(data?.deliveries ?? []).some((o) => ["RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(o.status)) && (
              <p className="rounded-xl bg-ink-50 px-3 py-3 text-sm text-ink-400">You're free — no active delivery. 🎉</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function EarningsChart({ deliveries }: { deliveries: any[] }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const fallback = days.map((label, i) => ({ label, value: [620, 740, 580, 900, 880, 1150, 760][i] }));
  const live = (deliveries ?? []).filter((o) => o.status === "DELIVERED");
  if (live.length) {
    const byDay = new Map<string, number>();
    live.forEach((o) => byDay.set(o.placedAt.slice(0, 10), (byDay.get(o.placedAt.slice(0, 10)) ?? 0) + ((o as any).riderPayout ?? 0)));
    const rows = [...byDay.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, v]) => ({ label: d.slice(5), value: v }));
    return (
      <>
        <AreaChart data={rows.length ? rows : fallback} valuePrefix="Rs " color="#16A34A" />
        <p className="mt-2 text-xs text-ink-400">Live payout totals from your completed deliveries.</p>
      </>
    );
  }
  return (
    <>
      <AreaChart data={fallback} valuePrefix="Rs " color="#16A34A" />
      <p className="mt-2 text-xs text-ink-400">Demo weekly pattern — complete deliveries to see live payouts.</p>
    </>
  );
}

function Deliveries({ riderId }: { riderId: string }) {
  const { data, loading } = useFetch<{ deliveries: any[] }>(`rider/deliveries?riderId=${riderId}`, `rdr-del-${riderId}`);
  const cols: Column<any>[] = [
    { key: "id", header: "Order", cell: (o) => <span className="font-mono text-xs font-semibold text-brand-700">{o.id}</span> },
    { key: "restaurant", header: "Pickup", cell: (o) => <span>{o.restaurantName}{o.deliveryDistanceKm ? <span className="block text-[11px] text-ink-400">{o.deliveryDistanceKm} km</span> : null}</span> },
    { key: "customer", header: "Drop-off", cell: (o) => o.customerName, hideBelow: "md" },
    { key: "payout", header: "Payout", cell: (o) => <span className="font-semibold">{formatNepaliRupees(payoutFor(o))}</span>, align: "right" },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "action", header: "Action", cell: (o) => <RiderActions riderId={riderId} order={o} /> },
    { key: "at", header: "Placed", cell: (o) => <span className="text-xs text-ink-400">{timeAgo(o.placedAt)}</span>, hideBelow: "lg" },
  ];
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Delivery history</h2>
          <p className="mt-0.5 text-xs text-ink-400">{data?.deliveries?.length ?? 0} deliveries · accept, then advance each order</p>
        </div>
      </div>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={data?.deliveries ?? []} loading={loading} empty="No deliveries yet." /></CardContent></Card>
    </>
  );
}

function Wallet({ riderId }: { riderId: string }) {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ wallet: any; transactions: any[]; payouts: number; rating: { average: number | null; count: number } }>(`rider/wallet?riderId=${riderId}&t=${tick}`, `rdr-wal-${riderId}-${tick}`);
  const [amt, setAmt] = React.useState("");
  const [withdrawing, setWithdrawing] = React.useState(false);
  const w = data?.wallet;

  const withdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const a = Math.round(Number(amt));
    if (!Number.isFinite(a) || a < 100) {
      push("Minimum cash-out is Rs. 100.", "error");
      return;
    }
    if ((w?.balance ?? 0) < a) {
      push(`Insufficient balance — Rs. ${(w?.balance ?? 0).toLocaleString("en-IN")} available.`, "error");
      return;
    }
    setWithdrawing(true);
    try {
      const res = await apiFetch<{ payout: { amount: number; reference: string } }>("rider/wallet/payout", { method: "POST", body: JSON.stringify({ riderId, amount: a }) });
      push(`Sent Rs. ${res.payout.amount.toLocaleString("en-IN")} to your bank (${res.payout.reference}).`);
      setAmt("");
      setTick(tick + 1);
    } catch (e) {
      push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Cash-out failed.", "error");
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Wallet & earnings</h2>
        <p className="mt-0.5 text-xs text-ink-400">Payouts credit instantly per completed delivery · cash out to bank anytime</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-ink-900 p-6 text-white">
          <p className="text-sm text-ink-300">Wallet balance</p>
          <p className="mt-1 font-display text-3xl font-bold">{formatNepaliRupees(w?.balance ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">Withdraw minimum Rs. 100</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-ink-500">Lifetime payouts</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(data?.payouts ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">from completed deliveries</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm font-medium text-ink-500">Rating</p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-ink-900">
            {data?.rating?.average ? data.rating.average.toFixed(1) : "—"}
            <RatingStars value={data?.rating?.average ?? 0} />
          </p>
          <p className="mt-1 text-xs text-ink-400">{data?.rating?.count ?? 0} rated deliveries</p>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-5">
        <Card className="sm:col-span-2">
          <CardHeader><CardTitle>Cash out</CardTitle><CardDescription>Mock bank transfer via esewa</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={withdraw} className="space-y-2">
              <input value={amt} onChange={(e) => setAmt(e.target.value)} type="number" min="100" placeholder="Amount (Rs.)" className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none" />
              <button type="submit" disabled={withdrawing} className="w-full rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50">
                {withdrawing ? "Withdrawing…" : `Withdraw ${amt ? formatNepaliRupees(Math.round(Number(amt))) : ""}`}
              </button>
              <p className="text-[11px] text-ink-400">Creates a real PAYOUT transaction via <code className="font-mono">POST /api/rider/wallet/payout</code>.</p>
            </form>
          </CardContent>
        </Card>
        <Card className="sm:col-span-3">
          <CardHeader><CardTitle>Transactions</CardTitle><CardDescription>Delivery payouts credited to your wallet</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {(data?.transactions ?? []).slice(0, 12).map((t: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-ink-50 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-ink-700">{t.label}</p>
                  <p className="text-[11px] text-ink-400">{timeAgo(t.at)} · {t.type} {t.reference ? `· ${t.reference}` : ""}</p>
                </div>
                <span className={`font-semibold ${(t.amount ?? 0) < 0 ? "text-ink-900" : "text-success"}`}>
                  {(t.amount ?? 0) >= 0 ? "+" : ""}{formatNepaliRupees(Math.abs(t.amount ?? 0))}
                </span>
              </div>
            ))}
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading && !(data?.transactions ?? []).length && (
              <p className="flex items-center gap-2 py-6 text-sm text-ink-400"><WalletIcon className="h-4 w-4" /> Complete a delivery to credit your wallet.</p>
            )}
          </CardContent>
        </Card>
      </div>
      {loading && <Skeleton className="mt-4 h-32 w-full" />}
    </>
  );
}

function Ratings({ riderId }: { riderId: string }) {
  const { data, loading } = useFetch<{ wallet: any; transactions: any[]; payouts: number; rating: { average: number | null; count: number } }>(`rider/wallet?riderId=${riderId}`, `rdr-rat-${riderId}`);
  const avg = data?.rating?.average ?? null;
  const count = data?.rating?.count ?? 0;
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Ratings</h2>
        <p className="mt-0.5 text-xs text-ink-400">Aggregated from order.riderRating on your completed deliveries</p>
      </div>
      <Card className="max-w-md p-6">
        <div className="flex items-center gap-3">
          <p className="font-display text-5xl font-bold text-ink-900">{avg ? avg.toFixed(1) : "—"}</p>
          <div>
            <RatingStars value={avg ?? 0} />
            <p className="mt-1 text-xs text-ink-400">{count} rated deliveries</p>
          </div>
        </div>
        <p className="mt-4 rounded-lg bg-cream px-3 py-2 text-xs text-ink-500">
          <MapPinned className="mr-1 inline h-3.5 w-3.5 text-brand-600" />
          Customers rate the delivery on this order; the score recalculates automatically.
        </p>
      </Card>
      {loading && <Skeleton className="mt-4 h-32 w-full" />}
    </>
  );
}