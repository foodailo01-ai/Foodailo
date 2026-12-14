"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn, formatNepaliRupees, formatNumber, timeAgo } from "@/lib/utils";
import {
  TrendingUp, TrendingDown, Users, ShoppingBag, DollarSign, Clock, AlertTriangle,
  ChefHat, Star, Package, CreditCard, MapPin, Wifi, Utensils, Truck,
  ClipboardList, Menu as MenuIcon, CookingPot, Calculator, Boxes, UserCog, Megaphone,
  Wallet, BarChart as BarChartIcon, Bot
} from "lucide-react";

interface OverviewData {
  kpis: {
    todaySales: number;
    todayOrders: number;
    avgOrderValue: number;
    gmv: number;
    foodCostPct: number;
    estimatedProfit: number;
    pendingOrders: number;
    rating: number;
    activeStaff: number;
    lowStockItems: number;
    wastageCost: number;
    tableOccupancy: number;
  };
  stats: {
    salesTrend: { label: string; value: number }[];
    hourDistribution: { label: string; value: number }[];
    topProducts: { name: string; qty: number; revenue: number }[];
    slowProducts: { name: string; qty: number }[];
    categoryMix: { label: string; value: number }[];
    customerRetention: { label: string; value: number }[];
  };
  delivery: {
    avgDeliveryTimeMin: number;
    restaurantWaitMin: number;
    cancellationRate: number;
    failedRate: number;
  };
  alerts: {
    id: string;
    type: "warning" | "info" | "success" | "danger";
    title: string;
    message: string;
    action?: { label: string; tab: string };
  }[];
  recommendations: {
    id: string;
    priority: "high" | "medium" | "low";
    title: string;
    insight: string;
    impact: string;
    action: { label: string; tab: string };
  }[];
  recentOrders: {
    id: string;
    customerName: string;
    total: number;
    status: string;
    orderType: string;
    tableNo: number | null;
    placedAt: string;
  }[];
  topStaff: { name: string; orders: number; rating: number }[];
}

export function Overview({ rid, onOpen }: { rid: string; onOpen: (tab: string) => void }) {
  const { push } = useToast();
  const [data, setData] = React.useState<OverviewData | null>(null);

  React.useEffect(() => {
    let alive = true;
    apiFetch<OverviewData>(`restaurant/overview?restaurantId=${rid}`)
      .then(d => alive && setData(d))
      .catch(() => push("Failed to load overview.", "error"))
      .finally(() => alive && undefined);
    return () => { alive = false; };
  }, [rid, push]);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <KpiRow kpis={data.kpis} />

      <Pillars data={data} onOpen={onOpen} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Sales trend (14 days)</CardTitle><CardDescription>Revenue per day</CardDescription></CardHeader>
          <CardContent><RevenueChart data={data.stats.salesTrend} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Orders per hour</CardTitle><CardDescription>When customers order</CardDescription></CardHeader>
          <CardContent><HourChart data={data.stats.hourDistribution} /></CardContent>
        </Card>
      </div>

      {data.alerts.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Smart alerts</CardTitle>
            <Badge tone="warning">{data.alerts.length} active</Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.alerts.map(alert => (
              <AlertCard key={alert.id} alert={alert} onOpen={onOpen} />
            ))}
          </CardContent>
        </Card>
      )}

      {data.recommendations.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle>Recommended actions</CardTitle>
            <Badge tone="brand">{data.recommendations.filter(r => r.priority === "high").length} high priority</Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.recommendations.map(rec => (
              <RecommendationRow key={rec.id} rec={rec} onOpen={onOpen} />
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Top products</CardTitle><CardDescription>Best sellers this week</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {data.stats.topProducts.slice(0, 5).map((p, i) => (
              <div key={p.name} className="flex items-center justify-between text-sm">
                <span className="text-ink-700">{i + 1}. {p.name}</span>
                <span className="text-xs text-ink-400">{p.qty} sold · {formatNepaliRupees(p.revenue, { compact: true })}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Category mix</CardTitle></CardHeader>
          <CardContent>
            <CategoryDonut data={data.stats.categoryMix} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Delivery health</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <MetricRow label="Avg delivery" value={`${data.delivery.avgDeliveryTimeMin} min`} icon={<Truck className="h-4 w-4" />} />
            <MetricRow label="Kitchen wait" value={`${data.delivery.restaurantWaitMin} min`} icon={<ChefHat className="h-4 w-4" />} />
            <MetricRow label="Cancellation" value={`${data.delivery.cancellationRate.toFixed(1)}%`} icon={<AlertTriangle className="h-4 w-4" />} />
            <MetricRow label="Failed rate" value={`${data.delivery.failedRate.toFixed(1)}%`} icon={<AlertTriangle className="h-4 w-4" />} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Recent orders</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.recentOrders.slice(0, 5).map(order => (
              <RecentOrderRow key={order.id} order={order} />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top performers</CardTitle><CardDescription>Staff by orders this week</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {data.topStaff.map((s, i) => (
              <div key={s.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-brand-600 bg-brand-50 rounded-full px-1.5 py-0.5">#{i + 1}</span>
                  <span className="font-semibold text-ink-900">{s.name}</span>
                </div>
                <div className="text-right text-xs text-ink-500">
                  <p>{s.orders} orders</p>
                  <p>{s.rating.toFixed(1)}★</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Pillars({ data, onOpen }: { data: OverviewData; onOpen: (tab: string) => void }) {
  const retention = data.stats.customerRetention[data.stats.customerRetention.length - 1];
  const tiles: { tab: string; label: string; sub: string; value: string; hint: string; icon: React.ReactNode; tone?: "ok" | "danger" }[] = [
    { tab: "orders", label: "Orders", sub: "Order management", value: String(data.kpis.todayOrders), hint: `${data.kpis.pendingOrders} pending`, icon: <ClipboardList className="h-4 w-4" />, tone: "ok" },
    { tab: "menu", label: "Menu", sub: "Menu management", value: data.stats.topProducts[0]?.name ?? "—", hint: `${data.stats.topProducts.length} best sellers`, icon: <MenuIcon className="h-4 w-4" /> },
    { tab: "kitchen", label: "Kitchen", sub: "Kitchen display", value: `${data.delivery.restaurantWaitMin} min`, hint: "avg kitchen wait", icon: <CookingPot className="h-4 w-4" /> },
    { tab: "foodcost", label: "Food cost", sub: "Food costing", value: `${data.kpis.foodCostPct}%`, hint: `est. profit ${formatNepaliRupees(data.kpis.estimatedProfit, { compact: true })}`, icon: <Calculator className="h-4 w-4" />, tone: data.kpis.foodCostPct > 40 ? "danger" : "ok" },
    { tab: "inventory", label: "Inventory", sub: "Stock & purchasing", value: String(data.kpis.lowStockItems), hint: "low stock items", icon: <Boxes className="h-4 w-4" />, tone: data.kpis.lowStockItems > 0 ? "danger" : "ok" },
    { tab: "staff", label: "Staff", sub: "Staff management", value: String(data.kpis.activeStaff), hint: "on shift now", icon: <UserCog className="h-4 w-4" /> },
    { tab: "customers", label: "Customers", sub: "CRM & loyalty", value: retention ? String(retention.value) : "—", hint: "orders today", icon: <Users className="h-4 w-4" /> },
    { tab: "marketing", label: "Marketing", sub: "Campaigns & coupons", value: String(data.stats.categoryMix.length), hint: "categories tracked", icon: <Megaphone className="h-4 w-4" /> },
    { tab: "finance", label: "Finance", sub: "Finance & settlements", value: formatNepaliRupees(data.kpis.estimatedProfit), hint: "est. profit", icon: <Wallet className="h-4 w-4" />, tone: "ok" },
    { tab: "analytics", label: "Analytics", sub: "Reports & trends", value: formatNepaliRupees(data.kpis.gmv, { compact: true }), hint: "GMV", icon: <BarChartIcon className="h-4 w-4" /> },
    { tab: "assistant", label: "AI Insights", sub: "Assistant", value: String(data.recommendations.length), hint: "recommendations ready", icon: <Bot className="h-4 w-4" /> },
  ];
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Business command center</CardTitle>
          <CardDescription>Orders · menu · kitchen · costing · inventory · staff · CRM · marketing · finance · analytics · AI — one dashboard</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tiles.map((t) => (
          <button
            key={t.tab}
            onClick={() => onOpen(t.tab)}
            className="group text-left rounded-xl border border-ink-100 p-3 transition hover:border-brand-300 hover:bg-cream"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold text-ink-600">
                <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", t.tone === "danger" ? "bg-red-50 text-danger" : "bg-brand-50 text-brand-600")}>{t.icon}</span>
                {t.label}
              </span>
              <span className="text-brand-500 opacity-0 transition group-hover:opacity-100">→</span>
            </div>
            <p className={cn("mt-2 truncate font-display text-base font-bold", t.tone === "danger" ? "text-danger" : "text-ink-900")}>{t.value}</p>
            <p className="mt-0.5 truncate text-[11px] text-ink-400">{t.sub} · {t.hint}</p>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}

function KpiRow({ kpis }: { kpis: OverviewData["kpis"] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <StatCard label="Today's sales" value={formatNepaliRupees(kpis.todaySales)} hint={`${formatNumber(kpis.todayOrders)} orders`} icon={<DollarSign className="h-4 w-4" />} accent />
      <StatCard label="Avg order value" value={formatNepaliRupees(kpis.avgOrderValue)} hint={`GMV ${formatNepaliRupees(kpis.gmv, { compact: true })}`} icon={<ShoppingBag className="h-4 w-4" />} />
      <StatCard label="Food cost" value={`${kpis.foodCostPct}%`} hint={`Est. profit ${formatNepaliRupees(kpis.estimatedProfit)}`} icon={<Package className="h-4 w-4" />} tone={kpis.foodCostPct > 40 ? "danger" : "ok"} />
      <StatCard label="Pending orders" value={formatNumber(kpis.pendingOrders)} hint={`Rating ${kpis.rating} ★`} icon={<Clock className="h-4 w-4" />} accent />
      <StatCard label="Tables occupied" value={`${kpis.tableOccupancy}%`} hint={`${kpis.activeStaff} staff on shift`} icon={<Utensils className="h-4 w-4" />} />
      <StatCard label="Wastage (30d)" value={formatNepaliRupees(kpis.wastageCost, { compact: true })} hint={`${kpis.lowStockItems} low stock items`} icon={<Package className="h-4 w-4" />} tone={kpis.wastageCost > 4000 ? "danger" : kpis.wastageCost > 1500 ? undefined : "ok"} />
    </div>
  );
}

function StatCard({ label, value, hint, icon, accent, tone }: { label: string; value: string; hint: string; icon: React.ReactNode; accent?: boolean; tone?: "ok" | "danger" }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", accent ? "bg-brand-50 text-brand-600" : tone === "danger" ? "bg-red-50 text-danger" : tone === "ok" ? "bg-green-50 text-green-700" : "bg-brand-50 text-brand-600")}>{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}

function RevenueChart({ data }: { data: OverviewData["stats"]["salesTrend"] }) {
  return (
    <svg viewBox="0 0 400 220" className="w-full h-48" preserveAspectRatio="none">
      <defs>
        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8590C" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#E8590C" stopOpacity="0" />
        </linearGradient>
      </defs>
      {data.length > 1 && (
        <>
          <path
            d={data.map((d, i) => `${i === 0 ? "M" : "L"}${i * (400 / (data.length - 1))},${220 - (d.value / Math.max(...data.map(x => x.value), 1)) * 200}`).join(" ")}
            fill="none" stroke="#E8590C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          />
          <path
            d={["M0,220", ...data.map((d, i) => `L${i * (400 / (data.length - 1))},${220 - (d.value / Math.max(...data.map(x => x.value), 1)) * 200}`), "L400,220 Z"].join(" ")}
            fill="url(#revGrad)"
          />
        </>
      )}
      {data.map((d, i) => (
        <circle key={i} cx={i * (400 / (data.length - 1))} cy={220 - (d.value / Math.max(...data.map(x => x.value), 1)) * 200} r="3" fill="#E8590C" />
      ))}
    </svg>
  );
}

function HourChart({ data }: { data: OverviewData["stats"]["hourDistribution"] }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end justify-around h-48 gap-1">
      {data.map(d => (
        <div key={d.label} className="flex flex-col items-center gap-1 flex-1">
          <div
            className="w-full bg-brand-600 rounded-t transition-all hover:bg-brand-500"
            style={{ height: `${(d.value / max) * 180}px`, minHeight: "4px" }}
            title={`${d.label}: ${d.value}`}
          />
          <span className="text-[10px] text-ink-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function CategoryDonut({ data }: { data: OverviewData["stats"]["categoryMix"] }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  let start = 0;
  return (
    <div className="flex items-center justify-center gap-4">
      <svg width="140" height="140" viewBox="0 0 140 140">
        {data.map((d, i) => {
          const pct = d.value / total;
          const angle = pct * 2 * Math.PI;
          const x = 70 + 55 * Math.cos(start - Math.PI / 2);
          const y = 70 + 55 * Math.sin(start - Math.PI / 2);
          const x2 = 70 + 55 * Math.cos(start + angle - Math.PI / 2);
          const y2 = 70 + 55 * Math.sin(start + angle - Math.PI / 2);
          const largeArc = angle > Math.PI ? 1 : 0;
          start += angle;
          const hue = (i * 137.5) % 360;
          return (
            <path
              key={d.label}
              d={`M70,70 L${x},${y} A55,55 0 ${largeArc},1 ${x2},${y2} Z`}
              fill={`hsl(${hue}, 65%, 55%)`}
            />
          );
        })}
        <circle cx="70" cy="70" r="35" fill="white" />
      </svg>
      <div className="space-y-1">
        {data.slice(0, 6).map((d, i) => (
          <div key={d.label} className="flex items-center gap-2 text-xs">
            <span className="h-2 w-2 rounded" style={{ background: `hsl(${(i * 137.5) % 360}, 65%, 55%)` }} />
            <span className="truncate text-ink-700">{d.label}</span>
            <span className="text-ink-400">{(d.value / total * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AlertCard({ alert, onOpen }: { alert: OverviewData["alerts"][0]; onOpen: (tab: string) => void }) {
  const tones = {
    warning: "border-amber-200 bg-amber-50/60 text-amber-800",
    info: "border-sky-200 bg-sky-50/60 text-sky-800",
    success: "border-green-200 bg-green-50/60 text-green-800",
    danger: "border-red-200 bg-red-50/60 text-red-800",
  };
  const icons = {
    warning: <AlertTriangle className="h-4 w-4" />,
    info: <Wifi className="h-4 w-4" />,
    success: <Star className="h-4 w-4" />,
    danger: <AlertTriangle className="h-4 w-4" />,
  };
  return (
    <div className={cn("rounded-xl border p-3 flex items-start gap-3", tones[alert.type])}>
      <span className="mt-0.5 shrink-0">{icons[alert.type]}</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{alert.title}</p>
        <p className="mt-0.5 text-xs">{alert.message}</p>
        {alert.action && (
          <button
            onClick={() => onOpen(alert.action!.tab)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-bold underline hover:no-underline"
          >
            {alert.action.label} <span>→</span>
          </button>
        )}
      </div>
    </div>
  );
}

function RecommendationRow({ rec, onOpen }: { rec: OverviewData["recommendations"][0]; onOpen: (tab: string) => void }) {
  const tones = {
    high: { tag: "bg-red-50 text-danger", dot: "bg-danger" },
    medium: { tag: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
    low: { tag: "bg-ink-100 text-ink-500", dot: "bg-ink-400" },
  } as const;
  return (
    <div className="rounded-xl border border-ink-100 p-3 flex items-start gap-3 hover:border-brand-300/60">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={cn("h-2 w-2 rounded-full", tones[rec.priority].dot)} />
          <p className="font-semibold text-sm text-ink-900">{rec.title}</p>
          <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase", tones[rec.priority].tag)}>{rec.priority}</span>
        </div>
        <p className="mt-1 text-xs text-ink-500">{rec.insight}</p>
        <p className="mt-1.5 text-xs font-semibold text-brand-700">Expected impact: {rec.impact}</p>
      </div>
      <Button size="sm" variant="outline" className="shrink-0" onClick={() => onOpen(rec.action.tab)}>
        {rec.action.label} <span>→</span>
      </Button>
    </div>
  );
}

function MetricRow({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2 text-ink-500">{icon} {label}</span>
      <span className="font-semibold text-ink-900">{value}</span>
    </div>
  );
}

function RecentOrderRow({ order }: { order: OverviewData["recentOrders"][0] }) {
  const statusTones: Record<string, "success" | "warning" | "info" | "neutral" | "danger"> = {
    PENDING: "warning", CONFIRMED: "info", PREPARING: "info", READY: "success",
    RIDER_ASSIGNED: "info", PICKED_UP: "info", ON_THE_WAY: "info", DELIVERED: "success",
    CANCELLED: "danger", FAILED: "danger", REFUNDED: "neutral"
  };
  return (
    <div className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2 text-sm">
      <div className="flex items-center gap-3">
        <span className="font-mono text-xs font-semibold text-brand-700">{order.id}</span>
        <div>
          <p className="font-semibold text-ink-900 truncate max-w-xs">{order.customerName}</p>
          <p className="text-xs text-ink-400">{order.orderType}{order.tableNo ? ` · T${order.tableNo}` : ""} · {timeAgo(order.placedAt)}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 text-right">
        <span className="font-semibold text-ink-900">{formatNepaliRupees(order.total)}</span>
        <Badge tone={statusTones[order.status] || "neutral"}>{order.status.replace(/_/g, " ")}</Badge>
      </div>
    </div>
  );
}