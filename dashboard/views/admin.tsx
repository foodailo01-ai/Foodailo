"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { KpiRow, Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { AreaChart, BarChart, DonutChart, Legend } from "@/components/ui/charts";
import { DataTable, type Column } from "@/components/ui/table";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { OrderStatusBadge, PaymentBadge, RestaurantStatusBadge, GenericStatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { Input, Select, Field } from "@/components/ui/forms";
import { SearchInput } from "@/components/ui/forms";
import { formatNepaliRupees, formatNumber, formatDateTime, timeAgo, initials } from "@/lib/utils";
import type { Role, Order } from "@/lib/types";
import { RESTAURANT_KIND_LABEL, RESTAURANT_TIER_LABEL } from "@/lib/types";
import {
  Receipt,
  Store,
  Users,
  Bike,
  FileText,
  MapPinned,
  TicketPercent,
  Gem,
  Wallet,
  Banknote,
  LifeBuoy,
  Star,
  ScrollText,
  Settings as SettingsIcon,
  Building2,
  BarChart3,
  Plus,
} from "lucide-react";

const NAV: NavItem[] = [
  { id: "orders", label: "Orders", icon: <Receipt className="h-4 w-4" /> },
  { id: "tenants", label: "Tenants", icon: <Store className="h-4 w-4" /> },
  { id: "restaurants", label: "Restaurants", icon: <Store className="h-4 w-4" /> },
  { id: "customers", label: "Customers", icon: <Users className="h-4 w-4" /> },
  { id: "riders", label: "Riders", icon: <Bike className="h-4 w-4" /> },
  { id: "applications", label: "Restaurant Apps", icon: <FileText className="h-4 w-4" /> },
  { id: "riderapps", label: "Rider Apps", icon: <Bike className="h-4 w-4" /> },
  { id: "delivery", label: "Delivery", icon: <MapPinned className="h-4 w-4" /> },
  { id: "dispatch", label: "Dispatch", icon: <Bike className="h-4 w-4" /> },
  { id: "coupons", label: "Coupons", icon: <TicketPercent className="h-4 w-4" /> },
  { id: "loyalty", label: "Loyalty", icon: <Gem className="h-4 w-4" /> },
  { id: "finance", label: "Finance", icon: <Wallet className="h-4 w-4" /> },
  { id: "payouts", label: "Payouts", icon: <Banknote className="h-4 w-4" /> },
  { id: "support", label: "Support", icon: <LifeBuoy className="h-4 w-4" /> },
  { id: "reviews", label: "Reviews", icon: <Star className="h-4 w-4" /> },
  { id: "audit", label: "Audit", icon: <ScrollText className="h-4 w-4" /> },
  { id: "corporate", label: "Corporate", icon: <Building2 className="h-4 w-4" /> },
  { id: "analytics", label: "Analytics", icon: <BarChart3 className="h-4 w-4" /> },
  { id: "settings", label: "Settings", icon: <SettingsIcon className="h-4 w-4" /> },
];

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

export function AdminDashboard({ role }: { role: Role }) {
  const [section, setSection] = React.useState<string>(() => {
    if (typeof window !== "undefined") return new URLSearchParams(window.location.search).get("section") ?? "overview";
    return "overview";
  });
  const { data: stats, loading: statsLoading } = useFetch<{ kpis: any; analytics: any; finance: any }>("admin/stats", "admin-stats");

  const header = (
    <div>
      <h1 className="font-display text-lg font-bold text-ink-900">Foodailo Admin</h1>
      <p className="text-xs text-ink-400">Marketplace, SaaS console, delivery network & finance</p>
    </div>
  );

  return (
    <DashboardShell nav={NAV} section={section} onSection={setSection} role={role} header={header}>
      {section === "overview" && (
        <>
          <Kpis kpis={stats?.kpis} finance={stats?.finance} />
          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Revenue trend (14 days)</CardTitle>
                <CardDescription>GMV across the marketplace</CardDescription>
              </CardHeader>
              <CardContent>
                <AreaChart data={stats?.analytics?.revenueTrend ?? []} valuePrefix="Rs " color="#FF6B00" loading={statsLoading} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Orders per hour</CardTitle>
                <CardDescription>24h distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <BarChart data={stats?.analytics?.hourDistribution ?? []} height={220} loading={statsLoading} />
              </CardContent>
            </Card>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Restaurant leaderboard</CardTitle>
                <CardDescription>By order volume</CardDescription>
              </CardHeader>
              <CardContent>
                <RestLeaderboard rows={stats?.analytics?.restaurantLeaderboard ?? []} loading={statsLoading} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>City performance</CardTitle>
                <CardDescription>Orders per city</CardDescription>
              </CardHeader>
              <CardContent>
                <DonutChart data={stats?.analytics?.cityPerformance ?? []} size={150} loading={statsLoading} />
                <Legend data={stats?.analytics?.cityPerformance ?? []} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Category performance</CardTitle>
                <CardDescription>Menu categories</CardDescription>
              </CardHeader>
              <CardContent>
                <BarChart data={stats?.analytics?.categoryPerformance ?? []} height={220} loading={statsLoading} />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {section === "orders" && <OrdersSection />}
      {section === "tenants" && <TenantsSection />}
      {section === "restaurants" && <RestaurantsSection />}
      {section === "customers" && <CustomersSection />}
      {section === "riders" && <RidersSection />}
      {section === "applications" && <ApplicationsSection />}
      {section === "riderapps" && <RiderAppsSection />}
      {section === "delivery" && <DeliverySection />}
      {section === "dispatch" && <DispatchSection />}
      {section === "coupons" && <CouponsSection />}
      {section === "loyalty" && <LoyaltySection />}
      {section === "finance" && <FinanceSection />}
      {section === "payouts" && <PayoutsSection />}
      {section === "support" && <SupportSection />}
      {section === "reviews" && <ReviewsSection />}
      {section === "audit" && <AuditSection />}
      {section === "corporate" && <CorporateSection />}
      {section === "analytics" && <AnalyticsSection />}
      {section === "settings" && <SettingsSection />}
    </DashboardShell>
  );
}

/* ---------------- Overview ---------------- */

function Kpis({ kpis, finance }: { kpis?: any; finance?: any }) {
  if (!kpis) return <Skeleton className="h-28 w-full" />;
  return (
    <KpiRow
      stats={[
        { label: "Today's orders", value: formatNumber(kpis.todaysOrders), hint: `${formatNumber(kpis.totalOrders)} total`, icon: <Receipt className="h-4 w-4" />, accent: true },
        { label: "GMV (all time)", value: formatNepaliRupees(kpis.gmv, { compact: true }), hint: `Foodailo cut ${formatNepaliRupees(kpis.commission, { compact: true })}`, icon: <Wallet className="h-4 w-4" /> },
        { label: "Active restaurants", value: formatNumber(kpis.activeRestaurants), hint: `${kpis.cancellationRate.toFixed(1)}% cancellation`, icon: <Store className="h-4 w-4" /> },
        { label: "Riders online", value: formatNumber(kpis.activeRiders), hint: `Avg ${kpis.avgDeliveryTimeMin} min delivery`, icon: <Bike className="h-4 w-4" /> },
        { label: "Avg order value", value: formatNepaliRupees(kpis.avgOrderValue), hint: `${formatNumber(kpis.activeCustomers)} customers`, icon: <Users className="h-4 w-4" /> },
        { label: "Foodailo revenue", value: formatNepaliRupees(finance?.foodailoRevenue ?? kpis.foodailoRevenue, { compact: true }), hint: "10% commission model", icon: <Banknote className="h-4 w-4" />, accent: true },
      ]}
    />
  );
}

function RestLeaderboard({ rows, loading }: { rows: { name: string; orders: number; gmv: number }[]; loading: boolean }) {
  if (loading) return <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-8 animate-pulse rounded bg-ink-100" />)}</div>;
  const max = Math.max(...rows.map((r) => r.orders), 1);
  return (
    <div className="space-y-3">
      {rows.slice(0, 5).map((r, i) => (
        <div key={r.name}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="font-medium text-ink-800">
              <span className="mr-1.5 text-ink-400">#{i + 1}</span>
              {r.name}
            </span>
            <span className="text-xs text-ink-400">{r.orders} orders · {formatNepaliRupees(r.gmv, { compact: true })}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${(r.orders / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Section scaffold ---------------- */

function SectionHeader({ title, sub, extra }: { title: string; sub?: string; extra?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-ink-400">{sub}</p>}
      </div>
      {extra}
    </div>
  );
}

/* ---------------- Orders ---------------- */

function OrdersSection() {
  const { data, loading } = useFetch<{ orders: any[] }>("admin/orders", "orders");
  const [status, setStatus] = React.useState("all");
  const rows = (data?.orders ?? []).filter((o) => status === "all" || o.status === status);
  const counts = (data?.orders ?? []).reduce<Record<string, number>>((a, o) => ((a[o.status] = (a[o.status] ?? 0) + 1), a), {});
  const cols: Column<any>[] = [
    { key: "id", header: "Order", cell: (o) => <span className="font-mono text-xs font-semibold text-brand-700">{o.id}</span> },
    { key: "restaurant", header: "Restaurant", cell: (o) => <span className="text-ink-800">{o.restaurantName}</span>, hideBelow: "md" },
    { key: "customer", header: "Customer", cell: (o) => o.customerName, hideBelow: "lg" },
    { key: "items", header: "Items", cell: (o) => <span className="text-ink-500">{o.items?.reduce((a: any, i: any) => a + i.qty, 0) ?? 0}</span>, align: "center" },
    { key: "total", header: "Total", cell: (o) => <span className="font-semibold">{formatNepaliRupees(o.total)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "pay", header: "Payment", cell: (o) => <PaymentBadge status={o.paymentStatus} />, hideBelow: "md" },
    { key: "at", header: "Placed", cell: (o) => <span className="text-xs text-ink-400">{timeAgo(o.placedAt)}</span>, hideBelow: "lg" },
  ];
  return (
    <>
      <SectionHeader title="Orders" sub={`${data?.orders?.length ?? 0} recent orders across the marketplace`} extra={
        <div className="no-scrollbar flex max-w-sm gap-1.5 overflow-x-auto">
          {["all", "PENDING", "PREPARING", "ON_THE_WAY", "DELIVERED", "CANCELLED"].map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${status === s ? "bg-ink-900 text-white" : "bg-white text-ink-500 shadow-sm"}`}>
              {s === "all" ? `All (${data?.orders?.length ?? 0})` : `${s.replace(/_/g, " ")} (${counts[s] ?? 0})`}
            </button>
          ))}
        </div>
      } />
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={rows} loading={loading} empty="No orders yet." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Restaurants ---------------- */

const REST_STATUS_FLOW: Record<string, string[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED", "PENDING"],
  APPROVED: ["SUSPENDED", "PENDING"],
  REJECTED: ["PENDING"],
  SUSPENDED: ["APPROVED", "REJECTED"],
};

function RestaurantsSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ restaurants: any[] }>(`admin/restaurants?t=${tick}`, `restaurants-${tick}`);
  const [busy, setBusy] = React.useState(false);
  const restaurants = data?.restaurants ?? [];

  const act = async (r: any, patch: any) => {
    setBusy(true);
    try {
      await apiFetch("admin/restaurants/update", { method: "POST", body: JSON.stringify({ restaurantId: r.id, ...patch }) });
      push(patch.verified != null ? `${r.name} ${patch.verified ? "verified (KYC ok)" : "verification removed"}.` : `${r.name} → ${patch.status}.`);
      setTick(tick + 1);
    } catch {
      push("Update failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const cols: Column<any>[] = [
    { key: "name", header: "Restaurant", cell: (r) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg text-sm" style={{ background: `${r.imageHue}22` }}>{r.emoji}</span>
          <div>
            <p className="font-semibold text-ink-900">{r.name} {r.verified && <span className="text-brand-600">✓</span>}</p>
            <p className="text-xs text-ink-400">{r.cuisine} · {r.area}, {r.city}</p>
          </div>
        </div>
      ) },
    { key: "rating", header: "Rating", cell: (r) => <Badge tone="success">{r.rating} ★</Badge>, align: "center", hideBelow: "md" },
    { key: "commission", header: "Commission", cell: (r) => `${r.commissionPct ?? 10}%`, align: "center", hideBelow: "md" },
    { key: "status", header: "Status", cell: (r) => <RestaurantStatusBadge status={r.status} /> },
    { key: "actions", header: "Manage", cell: (r) => (
        <div className="flex flex-wrap items-center gap-1">
          {(REST_STATUS_FLOW[r.status] ?? []).map((s) => (
            <button key={s} disabled={busy} onClick={() => act(r, { status: s })}
              className={`rounded-md px-2 py-1 text-[11px] font-bold transition disabled:opacity-40 ${s === "SUSPENDED" ? "bg-red-50 text-danger hover:bg-red-100" : s === "REJECTED" ? "bg-ink-100 text-ink-700 hover:bg-ink-200" : "bg-green-50 text-success hover:bg-green-100"}`}>
              {s === "APPROVED" ? "Approve" : s === "SUSPENDED" ? "Suspend" : s === "REJECTED" ? "Reject" : s === "PENDING" ? "Re-review" : "Reinstate"}
            </button>
          ))}
          {r.status === "APPROVED" && (
            <button disabled={busy} onClick={() => act(r, { verified: !r.verified })}
              className={`rounded-md px-2 py-1 text-[11px] font-bold transition disabled:opacity-40 ${r.verified ? "bg-ink-100 text-ink-700 hover:bg-ink-200" : "bg-brand-50 text-brand-700 hover:bg-brand-100"}`}>
              {r.verified ? "Unverify" : "Verify KYC"}
            </button>
          )}
        </div>
      ) },
  ];
  return (
    <>
      <SectionHeader title="Restaurants" sub={`${restaurants.length} restaurants · status changes drop/restore them from the marketplace instantly`} />
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={restaurants} loading={loading} empty="No restaurants." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Tenants & scaling ---------------- */

function TenantsSection() {
  const { data, loading } = useFetch<{ tenants: any[]; groups: any[]; scaling: any }>("admin/tenants", "tenants");
  const cols: Column<any>[] = [
    { key: "name", header: "Tenant workspace", cell: (t) => (
        <div>
          <p className="font-semibold text-ink-900">{t.name} {t.verified && <span className="text-brand-600">✓</span>}</p>
          <p className="text-xs text-ink-400">Owner: {t.ownerName ?? "—"} · {t.id}</p>
        </div>
      ) },
    { key: "kind", header: "Business type", cell: (t) => <Badge tone="brand">{RESTAURANT_KIND_LABEL[t.kind as keyof typeof RESTAURANT_KIND_LABEL] ?? t.kind}</Badge>, hideBelow: "md" },
    { key: "plan", header: "Plan", cell: (t) => <GenericStatusBadge status={RESTAURANT_TIER_LABEL[t.tier as keyof typeof RESTAURANT_TIER_LABEL] ?? t.tier} tone={t.tier === "SCALE" ? "success" : t.tier === "GROWTH" ? "brand" : "neutral"} />, hideBelow: "lg" },
    { key: "spread", header: "Spread", cell: (t) => `${t.branchCount} branch${t.branchCount === 1 ? "" : "es"} · ${t.menuItems} menu items`, hideBelow: "md" },
    { key: "group", header: "Group", cell: (t) => (t.groupId ? <Badge tone="warning">Group member</Badge> : <span className="text-xs text-ink-400">—</span>), hideBelow: "lg" },
    { key: "status", header: "Status", cell: (t) => <RestaurantStatusBadge status={t.status} /> },
  ];
  const s = data?.scaling;
  return (
    <>
      <SectionHeader
        title="Tenants & scaling"
        sub={`${s?.tenantCount ?? 0} restaurant tenants, ${s?.seats ?? 0} branch workspaces, ${s?.teamAccounts ?? 0} employee accounts`}
      />
      {s && (
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Card>
            <CardHeader><CardTitle className="text-sm">Tenant count</CardTitle><CardDescription>Restaurant workspaces on the platform</CardDescription></CardHeader>
            <CardContent>
              <p className="font-display text-2xl font-bold text-ink-900">{formatNumber(s.tenantCount)}</p>
              <p className="mt-1 text-xs text-ink-400">{formatNumber(s.approvedTenants)} approved & live</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Branch seats</CardTitle><CardDescription>Isolated workspaces per venue</CardDescription></CardHeader>
            <CardContent>
              <p className="font-display text-2xl font-bold text-ink-900">{formatNumber(s.seats)}</p>
              <p className="mt-1 text-xs text-ink-400">Each branch scoped to its own venue</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm">Team accounts</CardTitle><CardDescription>Owners, group owners, managers & staff</CardDescription></CardHeader>
            <CardContent>
              <p className="font-display text-2xl font-bold text-ink-900">{formatNumber(s.teamAccounts)}</p>
              <p className="mt-1 text-xs text-ink-400">RBAC enforced per tenant</p>
            </CardContent>
          </Card>
        </div>
      )}
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={data?.tenants ?? []} loading={loading} empty="No tenants yet." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Customers ---------------- */

function CustomersSection() {
  const { data, loading } = useFetch<{ customers: any[] }>("admin/customers", "customers");
  const [q, setQ] = React.useState("");
  const rows = (data?.customers ?? []).filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || (c.email ?? "").toLowerCase().includes(q.toLowerCase()));
  const cols: Column<any>[] = [
    { key: "name", header: "Customer", cell: (c) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: c.avatarColor ?? "#FF6B00" }}>{initials(c.name)}</span>
          <div>
            <p className="font-semibold text-ink-900">{c.name}</p>
            <p className="text-xs text-ink-400">{c.phone}</p>
          </div>
        </div>
      ) },
    { key: "email", header: "Email", cell: (c) => c.email ?? "—", hideBelow: "md" },
    { key: "created", header: "Joined", cell: (c) => <span className="text-xs text-ink-400">{timeAgo(c.createdAt)}</span>, hideBelow: "lg" },
    { key: "active", header: "Status", cell: (c) => <Badge tone={c.active ? "success" : "neutral"}>{c.active ? "Active" : "Inactive"}</Badge> },
  ];
  return (
    <>
      <SectionHeader title="Customers" sub={`${data?.customers?.length ?? 0} registered customers`} extra={
        <div className="w-64"><SearchInput value={q} onChange={setQ} placeholder="Search customers…" /></div>
      } />
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={rows} loading={loading} empty="No customers yet." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Riders ---------------- */

function RidersSection() {
  const { data, loading } = useFetch<{ riders: any[] }>("admin/riders", "riders");
  const cols: Column<any>[] = [
    { key: "name", header: "Rider", cell: (r) => (
        <div>
          <p className="font-semibold text-ink-900">{r.name}</p>
          <p className="text-xs text-ink-400">{r.phone} · {r.zoneName ?? r.vehicleType}</p>
        </div>
      ) },
    { key: "vehicle", header: "Vehicle", cell: (r) => r.vehicleType ?? "—", hideBelow: "md" },
    { key: "earnings", header: "Weekly", cell: (r) => <span className="font-semibold">{formatNepaliRupees(r.weeklyEarnings ?? 0)}</span>, align: "right" },
    { key: "rating", header: "Rating", cell: (r) => <Badge tone="success">{r.rating ?? "—"} ★</Badge>, align: "center", hideBelow: "md" },
    { key: "status", header: "Status", cell: (r) => <GenericStatusBadge status={r.status ?? "ACTIVE"} tone={r.status === "SUSPENDED" ? "danger" : r.accepted ? "success" : "warning"} /> },
  ];
  return (
    <>
      <SectionHeader title="Riders" sub={`${data?.riders?.length ?? 0} riders in the delivery network`} />
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={data?.riders ?? []} loading={loading} empty="No riders yet." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Applications ---------------- */

const APP_FLOW: Record<string, string[]> = {
  PENDING: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
};

function ApplicationsSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ applications: any[] }>(`admin/applications?t=${tick}`, `apps-${tick}`);
  const [sel, setSel] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const apps = data?.applications ?? [];
  const pending = apps.filter((a) => a.status === "PENDING" || a.status === "UNDER_REVIEW").length;
  const selected = apps.find((a) => a.id === sel) ?? null;

  const act = async (a: any, patch: any) => {
    setBusy(true);
    try {
      await apiFetch<{ application: any }>("admin/applications/update", {
        method: "POST",
        body: JSON.stringify({ applicationId: a.id, ...patch }),
      });
      setTick(tick + 1);
    } catch {
      push("Update failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SectionHeader title="Join applications" sub="Restaurant onboarding — Pending → Under review → Approved / Rejected" />
      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <KpiRow stats={[
          { label: "In pipeline", value: pending },
          { label: "Applications", value: apps.length },
        ]} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>Queue</CardTitle><CardDescription>Select an application to triage it</CardDescription></CardHeader>
          <CardContent className="space-y-2 p-4">
            {loading && <Skeleton className="h-48 w-full" />}
            {!loading && apps.length === 0 && <p className="py-10 text-center text-sm text-ink-400">No applications.</p>}
            {apps.map((a) => (
              <button
                key={a.id}
                onClick={() => setSel(a.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${sel === a.id ? "border-brand-300 bg-brand-50/50 ring-1 ring-brand-300" : "border-ink-100 hover:border-ink-200"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-brand-700">{a.id}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={a.status === "PENDING" ? "warning" : a.status === "UNDER_REVIEW" ? "info" : a.status === "APPROVED" ? "success" : "danger"}>{a.status}</Badge>
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-bold text-ink-600">{a.step}/10</span>
                  </div>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-ink-900">{a.restaurantName}</p>
                <p className="truncate text-xs text-ink-400">{a.ownerName} · {a.city} · {a.ownerPhone} · {timeAgo(a.submittedAt)}</p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{selected ? `${selected.restaurantName}` : "Application detail"}</CardTitle><CardDescription>{selected ? `${selected.id} · ${selected.city}` : "Pick an application on the left"}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {selected && (
              <>
                <div className="rounded-xl bg-cream/70 px-3 py-2.5 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Owner</p>
                  <p className="mt-0.5 font-semibold text-ink-900">{selected.ownerName}</p>
                  <p className="text-xs text-ink-500">{selected.ownerPhone}</p>
                </div>
                {selected.note && <p className="rounded-xl bg-ink-50 px-3 py-2 text-sm text-ink-700">{selected.note}</p>}
                <div>
                  <div className="flex items-center justify-between text-xs text-ink-400">
                    <span>Onboarding step</span><span className="font-semibold text-ink-700">{selected.step} / 10</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${selected.step * 10}%` }} />
                  </div>
                  {selected.status !== "APPROVED" && selected.status !== "REJECTED" && (
                    <div className="mt-2 flex items-center gap-2">
                      <button onClick={() => act(selected, { step: Math.max(1, selected.step - 1) })} className="rounded-lg border border-ink-200 px-2 py-1 text-xs font-semibold text-ink-600 hover:bg-ink-50" disabled={busy}>−</button>
                      <div className="flex-1" />
                      <button onClick={() => act(selected, { step: Math.min(10, selected.step + 1) })} className="rounded-lg border border-ink-200 px-2 py-1 text-xs font-semibold text-ink-600 hover:bg-ink-50" disabled={busy}>+</button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 border-t border-ink-100 pt-3">
                  {(APP_FLOW[selected.status] ?? []).map((s) => (
                    <Button key={s} size="sm" variant={s === "REJECTED" ? "outline" : "primary"} disabled={busy} onClick={() => act(selected, { status: s, ...(s === "APPROVED" ? { step: 10 } : {}) })}>{s}</Button>
                  ))}
                  {selected.status === "APPROVED" && <span className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-bold text-success">Live — menu visible on foodailo.com</span>}
                  {selected.status === "REJECTED" && <span className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-danger">Rejected — applicant notified</span>}
                </div>
                {selected.status === "APPROVED" && selected.partnerAccount && (
                  <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Foodailo partner account</p>
                    <div className="mt-2 grid gap-1.5 text-sm">
                      {[
                        ["Account", selected.partnerAccount.accountNo],
                        ["Restaurant ID", selected.partnerAccount.restaurantId],
                        ["Branch", `${selected.partnerAccount.branchName} · ${selected.partnerAccount.address}`],
                        ["Status", selected.partnerAccount.partnerStatus],
                        ["Plan", selected.partnerAccount.planName],
                        ["Commission", `${selected.partnerAccount.commissionPct}%`],
                      ].map(([k, v]) => (
                        <div key={k as string} className="flex items-baseline justify-between gap-2">
                          <span className="text-xs text-ink-500">{k}</span>
                          <span className="text-right font-semibold text-ink-800">{v}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 rounded-lg border border-dashed border-brand-300 bg-white/70 p-2.5 text-sm">
                      <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Initial login sent to owner</p>
                      <p className="mt-1 text-xs text-ink-500">{selected.partnerAccount.initialLogin.note}</p>
                      <p className="mt-1 font-mono text-xs text-ink-700">
                        /login · {selected.partnerAccount.initialLogin.identifier} · any password
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

const RIDER_FLOW: Record<string, string[]> = {
  PENDING: ["UNDER_REVIEW", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: [],
};

function RiderAppsSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ applications: any[] }>(`admin/rider-applications?t=${tick}`, `riderapps-${tick}`);
  const [sel, setSel] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const apps = data?.applications ?? [];
  const pending = apps.filter((a) => a.status === "PENDING" || a.status === "UNDER_REVIEW").length;
  const selected = apps.find((a) => a.id === sel) ?? null;

  const act = async (a: any, patch: any) => {
    setBusy(true);
    try {
      await apiFetch<{ application: any }>("admin/rider-applications/update", {
        method: "POST",
        body: JSON.stringify({ applicationId: a.id, ...patch }),
      });
      setTick(tick + 1);
    } catch {
      push("Update failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SectionHeader title="Rider applications" sub="Delivery partner onboarding — Pending → Under review → Approved / Rejected" />
      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <KpiRow stats={[
          { label: "In pipeline", value: pending },
          { label: "Applications", value: apps.length },
        ]} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>Queue</CardTitle><CardDescription>Select an application to triage it</CardDescription></CardHeader>
          <CardContent className="space-y-2 p-4">
            {loading && <Skeleton className="h-48 w-full" />}
            {!loading && apps.length === 0 && <p className="py-10 text-center text-sm text-ink-400">No applications.</p>}
            {apps.map((a) => (
              <button
                key={a.id}
                onClick={() => setSel(a.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${sel === a.id ? "border-brand-300 bg-brand-50/50 ring-1 ring-brand-300" : "border-ink-100 hover:border-ink-200"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-brand-700">{a.id}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={a.status === "PENDING" ? "warning" : a.status === "UNDER_REVIEW" ? "info" : a.status === "APPROVED" ? "success" : "danger"}>{a.status}</Badge>
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-bold text-ink-600">{a.step}/10</span>
                  </div>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-ink-900">{a.fullName} · {a.vehicleType}</p>
                <p className="truncate text-xs text-ink-400">{a.city} · {a.phone} · {timeAgo(a.submittedAt)}</p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{selected ? selected.fullName : "Application detail"}</CardTitle><CardDescription>{selected ? `${selected.id} · ${selected.city}` : "Pick an application on the left"}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {selected && (
              <>
                <div className="rounded-xl bg-cream/70 px-3 py-2.5 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-ink-400">Rider</p>
                  <p className="mt-0.5 font-semibold text-ink-900">{selected.fullName}</p>
                  <p className="text-xs text-ink-500">{selected.phone} · {selected.vehicleType}</p>
                </div>
                {selected.note && <p className="rounded-xl bg-ink-50 px-3 py-2 text-sm text-ink-700">{selected.note}</p>}
                <div>
                  <div className="flex items-center justify-between text-xs text-ink-400">
                    <span>Onboarding step</span><span className="font-semibold text-ink-700">{selected.step} / 10</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${selected.step * 10}%` }} />
                  </div>
                  {selected.status !== "APPROVED" && selected.status !== "REJECTED" && (
                    <div className="mt-2 flex items-center gap-2">
                      <button onClick={() => act(selected, { step: Math.max(1, selected.step - 1) })} className="rounded-lg border border-ink-200 px-2 py-1 text-xs font-semibold text-ink-600 hover:bg-ink-50" disabled={busy}>−</button>
                      <div className="flex-1" />
                      <button onClick={() => act(selected, { step: Math.min(10, selected.step + 1) })} className="rounded-lg border border-ink-200 px-2 py-1 text-xs font-semibold text-ink-600 hover:bg-ink-50" disabled={busy}>+</button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 border-t border-ink-100 pt-3">
                  {(RIDER_FLOW[selected.status] ?? []).map((s) => (
                    <Button key={s} size="sm" variant={s === "REJECTED" ? "outline" : "primary"} disabled={busy} onClick={() => act(selected, { status: s, ...(s === "APPROVED" ? { step: 10 } : {}) })}>{s}</Button>
                  ))}
                  {selected.status === "APPROVED" && <span className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-bold text-success">Approved — rider can download the app</span>}
                  {selected.status === "REJECTED" && <span className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-danger">Rejected — applicant notified</span>}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

/* ---------------- Delivery ---------------- */

function DeliverySection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ zones: any[]; stats: any }>(`admin/delivery?t=${tick}`, `delivery-${tick}`);
  const [busy, setBusy] = React.useState(false);
  const [editZone, setEditZone] = React.useState<any | null>(null);
  const [ef, setEf] = React.useState({ deliveryFee: "", minOrder: "", freeDeliveryAbove: "" });

  const toggle = async (z: any) => {
    setBusy(true);
    try {
      await apiFetch("admin/delivery-zones/update", { method: "POST", body: JSON.stringify({ zoneId: z.id, active: !z.active }) });
      push(`${z.city} · ${z.zone} ${z.active ? "paused" : "activated"}.`);
      setTick(tick + 1);
    } catch {
      push("Toggle failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (z: any) => {
    setEditZone(z);
    setEf({ deliveryFee: String(z.deliveryFee ?? z.fee ?? ""), minOrder: String(z.minOrder ?? ""), freeDeliveryAbove: z.freeDeliveryAbove == null ? "" : String(z.freeDeliveryAbove) });
  };

  const saveEdit = async () => {
    if (!editZone) return;
    setBusy(true);
    try {
      await apiFetch("admin/delivery-zones/update", {
        method: "POST",
        body: JSON.stringify({
          zoneId: editZone.id,
          deliveryFee: ef.deliveryFee === "" ? undefined : Number(ef.deliveryFee),
          minOrder: ef.minOrder === "" ? undefined : Number(ef.minOrder),
          freeDeliveryAbove: ef.freeDeliveryAbove === "" ? null : Number(ef.freeDeliveryAbove),
        }),
      });
      push(`${editZone.city} · ${editZone.zone} terms updated.`);
      setEditZone(null);
      setTick(tick + 1);
    } catch {
      push("Update failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const cols: Column<any>[] = [
    { key: "name", header: "Zone", cell: (z) => (
        <div>
          <p className="font-semibold text-ink-900">{z.city} · {z.zone}</p>
          <p className="text-xs text-ink-400">{z.minKm}–{z.maxKm} km</p>
        </div>
      ) },
    { key: "fee", header: "Delivery fee", cell: (z) => <span className="font-semibold">{formatNepaliRupees(z.deliveryFee)}</span>, align: "right" },
    { key: "min", header: "Min order", cell: (z) => formatNepaliRupees(z.minOrder), align: "right", hideBelow: "md" },
    { key: "free", header: "Free above", cell: (z) => (z.freeDeliveryAbove ? `Rs. ${formatNepaliRupees(z.freeDeliveryAbove)}` : "—"), align: "right", hideBelow: "md" },
    { key: "active", header: "Active", cell: (z) => (
        <button onClick={() => toggle(z)} disabled={busy} className={`relative h-5 w-9 rounded-full transition ${z.active ? "bg-success" : "bg-ink-200"}`} aria-label="Toggle zone">
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${z.active ? "left-4" : "left-0.5"}`} />
        </button>
      ) },
    { key: "edit", header: "", cell: (z) => <button onClick={() => openEdit(z)} className="rounded-md bg-ink-100 px-2 py-1 text-[11px] font-bold text-ink-700 hover:bg-ink-200">Edit terms</button>, align: "right" },
  ];
  const s = data?.stats;
  return (
    <>
      <SectionHeader
        title="Delivery network"
        sub="Zone terms and availability — pausing a zone takes it out of checkout pricing"
        extra={<a href="/dashboard/admin?section=dispatch" className="rounded-lg bg-ink-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-ink-700">Open live dispatch</a>}
      />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat label="Avg delivery time" value={s ? `${s.avgDeliveryTimeMin} min` : "—"} />
        <MiniStat label="Restaurant wait" value={s ? `${s.restaurantWaitMin} min` : "—"} />
        <MiniStat label="Cancellation rate" value={s ? `${s.cancellationRate.toFixed(1)}%` : "—"} />
        <MiniStat label="Avg distance" value={s ? `${s.avgDistanceKm} km` : "—"} />
      </div>
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={data?.zones ?? []} loading={loading} empty="No delivery zones." />
        </CardContent>
      </Card>

      {editZone && (
        <Modal open onClose={() => !busy && setEditZone(null)} title={`${editZone.city} · ${editZone.zone} terms`} size="sm"
          footer={<>
            <Button variant="outline" size="sm" onClick={() => setEditZone(null)}>Cancel</Button>
            <Button size="sm" onClick={saveEdit} disabled={busy}>Save terms</Button>
          </>}>
          <div className="space-y-3">
            <Field label="Delivery fee (Rs.)"><Input type="number" value={ef.deliveryFee} onChange={(e) => setEf({ ...ef, deliveryFee: e.target.value })} /></Field>
            <Field label="Minimum order (Rs.)"><Input type="number" value={ef.minOrder} onChange={(e) => setEf({ ...ef, minOrder: e.target.value })} /></Field>
            <Field label="Free delivery above (Rs., empty = never)"><Input type="number" value={ef.freeDeliveryAbove} onChange={(e) => setEf({ ...ef, freeDeliveryAbove: e.target.value })} /></Field>
            <p className="text-xs text-ink-400">Changes apply to checkout fees and zone constraints instantly.</p>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ---------------- Coupons ---------------- */

function CouponsSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ coupons: any[] }>(`admin/coupons?t=${tick}`, `coupons-${tick}`);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const coupons = data?.coupons ?? [];
  const live = coupons.filter((c) => c.active).length;
  const usedTotal = coupons.reduce((a, c) => a + (c.usedCount ?? 0), 0);

  const toggle = async (c: any) => {
    setBusy(true);
    try {
      await apiFetch("admin/coupons/update", { method: "POST", body: JSON.stringify({ couponId: c.id, active: !c.active }) });
      push(c.active ? `${c.code} deactivated — hidden from checkout.` : `${c.code} is live.`);
      setTick(tick + 1);
    } catch {
      push("Toggle failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const cols: Column<any>[] = [
    { key: "code", header: "Code", cell: (c) => <span className="font-mono text-xs font-bold text-brand-700">{c.code}</span> },
    { key: "desc", header: "Description", cell: (c) => c.title ?? "—", hideBelow: "md" },
    { key: "value", header: "Value", cell: (c) => (c.type === "PERCENT" ? `${c.value}% off` : c.type === "FREE_DELIVERY" ? "Free delivery" : formatNepaliRupees(c.value)), align: "right" },
    { key: "min", header: "Min order", cell: (c) => formatNepaliRupees(c.minOrder ?? 0), align: "right", hideBelow: "lg" },
    { key: "usage", header: "Redemptions", cell: (c) => {
        const pct = c.usageLimit ? Math.min(100, Math.round((c.usedCount / c.usageLimit) * 100)) : 0;
        return (
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-100">
              <div className={`h-full rounded-full ${pct >= 100 ? "bg-danger" : "bg-brand-500"}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-ink-500">{c.usedCount ?? 0}/{c.usageLimit ?? 0}</span>
          </div>
        );
      } },
    { key: "active", header: "Live", cell: (c) => (
        <button onClick={() => toggle(c)} disabled={busy} className={`relative h-5 w-9 rounded-full transition ${c.active ? "bg-success" : "bg-ink-200"}`} aria-label={c.active ? "Deactivate" : "Activate"}>
          <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${c.active ? "left-4" : "left-0.5"}`} />
        </button>
      ) },
  ];
  return (
    <>
      <SectionHeader title="Coupons & flash sales" sub="Admin-created codes surface instantly at checkout" extra={<Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}><Plus className="mr-1 h-4 w-4" />Create coupon</Button>} />
      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <KpiRow stats={[
          { label: "Coupons", value: coupons.length },
          { label: "Live", value: live },
          { label: "Redemptions", value: usedTotal },
        ]} />
      </div>
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={coupons} loading={loading} empty="No coupons. Create one to push it to checkout." />
        </CardContent>
      </Card>
      <CouponCreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={() => { setTick(tick + 1); setCreateOpen(false); }} />
    </>
  );
}

function CouponCreateModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const { push } = useToast();
  const { data: mkt } = useFetch<{ restaurants: any[] }>("market", "coupon-mkt");
  const [f, setF] = React.useState({ code: "", title: "", type: "PERCENT", value: "", maxDiscount: "", minOrder: "0", usageLimit: "500", restaurantId: "" });
  const [sending, setSending] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.code || !f.value) {
      push("Code and value are required.", "error");
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch<{ coupon: any }>("admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: f.code, title: f.title || undefined, type: f.type,
          value: Number(f.value),
          maxDiscount: f.maxDiscount ? Number(f.maxDiscount) : undefined,
          minOrder: Number(f.minOrder || 0),
          usageLimit: Number(f.usageLimit || 100),
          restaurantId: f.restaurantId || undefined,
        }),
      });
      push(`${res.coupon.code} created — live at checkout now.`);
      onCreated();
      setF({ code: "", title: "", type: "PERCENT", value: "", maxDiscount: "", minOrder: "0", usageLimit: "500", restaurantId: "" });
    } catch {
      push("Could not create coupon (demo server).", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create coupon" size="md"
      footer={<>
        <Button variant="outline" size="sm" onClick={onClose}>Cancel</Button>
        <Button size="sm" type="submit" form="coupon-form" disabled={sending}>{sending ? "Creating…" : "Create coupon"}</Button>
      </>}>
      <form id="coupon-form" onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Code"><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="FLAT100" /></Field>
          <Field label="Type">
            <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              <option value="PERCENT">Percent off</option>
              <option value="FIXED">Fixed amount</option>
              <option value="FREE_DELIVERY">Free delivery</option>
              <option value="FIRST_ORDER">First order only</option>
            </Select>
          </Field>
          <Field label={f.type === "PERCENT" ? "Percent (%)" : f.type === "FREE_DELIVERY" ? "Any value" : "Amount (Rs.)"}>
            <Input type="number" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} placeholder={f.type === "PERCENT" ? "15" : "150"} />
          </Field>
          <Field label="Min order (Rs.)"><Input type="number" value={f.minOrder} onChange={(e) => setF({ ...f, minOrder: e.target.value })} /></Field>
          <Field label="Usage limit"><Input type="number" value={f.usageLimit} onChange={(e) => setF({ ...f, usageLimit: e.target.value })} /></Field>
          <Field label="Max discount (Rs., percent only)"><Input type="number" value={f.maxDiscount} onChange={(e) => setF({ ...f, maxDiscount: e.target.value })} placeholder="200" /></Field>
        </div>
        <Field label="Restaurant (optional — leave empty for marketplace-wide)">
          <Select value={f.restaurantId} onChange={(e) => setF({ ...f, restaurantId: e.target.value })}>
            <option value="">All restaurants</option>
            {(mkt?.restaurants ?? []).map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        </Field>
        <p className="text-xs text-ink-400">New coupons start live and appear in checkout and the public market list immediately.</p>
      </form>
    </Modal>
  );
}

/* ---------------- Loyalty ---------------- */

function LoyaltySection() {
  const { data, loading } = useFetch<{ levels: any[] }>("admin/loyalty", "loyalty");
  const cols: Column<any>[] = [
    { key: "name", header: "Level", cell: (l) => <span className="flex items-center gap-2"><Gem className="h-4 w-4 text-brand-500" /><span className="font-semibold text-ink-900">{l.name}</span></span> },
    { key: "min", header: "Min points", cell: (l) => formatNumber(l.minPoints ?? 0), align: "right" },
    { key: "discount", header: "Reward", cell: (l) => `${l.discountPct ?? 0}% discount`, align: "center", hideBelow: "md" },
    { key: "cashback", header: "Cashback", cell: (l) => `${l.cashbackPct ?? 0}%`, align: "center", hideBelow: "md" },
    { key: "freeDelivery", header: "Free delivery", cell: (l) => <Badge tone={l.freeDelivery ? "success" : "neutral"}>{l.freeDelivery ? "Yes" : "No"}</Badge>, align: "center" },
  ];
  return (
    <>
      <SectionHeader title="Loyalty program" sub="Configurable tiers, points and rewards" />
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={data?.levels ?? []} loading={loading} empty="No loyalty levels." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Finance ---------------- */

function FinanceSection() {
  const { data, loading } = useFetch<{ finance: any; payments: any[]; wallets: any[] }>("admin/finance", "finance");
  const f = data?.finance;
  if (!f && loading) return <SectionHeader title="Finance" sub="Loading…" />;
  const payCols: Column<any>[] = [
    { key: "id", header: "Payment", cell: (p) => <span className="font-mono text-xs text-brand-700">{p.id}</span> },
    { key: "orderId", header: "Order", cell: (p) => p.orderId, hideBelow: "md" },
    { key: "method", header: "Method", cell: (p) => p.method ?? "COD", hideBelow: "md" },
    { key: "amount", header: "Amount", cell: (p) => <span className="font-semibold">{formatNepaliRupees(p.amount)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (p) => <PaymentBadge status={p.status} /> },
    { key: "at", header: "Created", cell: (p) => <span className="text-xs text-ink-400">{timeAgo(p.createdAt)}</span>, hideBelow: "lg" },
  ];
  const walletCols: Column<any>[] = [
    { key: "owner", header: "Wallet", cell: (w) => (
        <div>
          <p className="font-semibold text-ink-900">{w.ownerName ?? w.ownerId}</p>
          <p className="text-xs text-ink-400">{w.ownerType}</p>
        </div>
      ) },
    { key: "balance", header: "Balance", cell: (w) => <span className="font-semibold">{formatNepaliRupees(w.balance ?? 0)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (w) => <Badge tone={w.locked ? "danger" : "success"}>{w.locked ? "Locked" : "Active"}</Badge> },
  ];
  return (
    <>
      <SectionHeader title="Finance & wallets" sub="Revenue split, payouts pending and wallet liability" />
      <KpiRow stats={[
        { label: "GMV", value: formatNepaliRupees(f?.gmv ?? 0, { compact: true }), accent: true },
        { label: "Foodailo revenue", value: formatNepaliRupees(f?.foodailoRevenue ?? 0, { compact: true }) },
        { label: "Restaurant revenue", value: formatNepaliRupees(f?.restaurantRevenue ?? 0, { compact: true }) },
        { label: "Pending payout", value: formatNepaliRupees(f?.pendingPayout ?? 0, { compact: true }) },
        { label: "Wallet liability", value: formatNepaliRupees(f?.walletLiability ?? 0, { compact: true }) },
        { label: "Delivery revenue", value: formatNepaliRupees(f?.deliveryRevenue ?? 0, { compact: true }) },
      ]} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Recent payments</CardTitle><CardDescription>Latest transactions</CardDescription></CardHeader>
          <CardContent className="p-0">
            <DataTable columns={payCols} rows={data?.payments ?? []} loading={loading} empty="No payments." />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Wallets</CardTitle><CardDescription>Customer & rider balances</CardDescription></CardHeader>
          <CardContent className="p-0">
            <DataTable columns={walletCols} rows={data?.wallets ?? []} loading={loading} empty="No wallets." />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

/* ---------------- Dispatch ---------------- */

const LIVE_STATUSES = ["READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"];

function DispatchSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ readyOrders: any[]; riders: any[] }>(`admin/dispatch?t=${tick}`, `dispatch-${tick}`);
  const [assign, setAssign] = React.useState<any | null>(null);
  const [riderId, setRiderId] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const ready = (data?.readyOrders ?? []).filter((o) => o.status === "READY" || o.status === "RIDER_ASSIGNED");
  const live = (data?.readyOrders ?? []).filter((o) => !["READY", "RIDER_ASSIGNED"].includes(o.status));
  const riders = data?.riders ?? [];
  const free = riders.filter((r) => r.status !== "ON_DELIVERY");

  const doAssign = async () => {
    if (!assign || !riderId) return;
    setBusy(true);
    try {
      await apiFetch("admin/dispatch/assign", { method: "POST", body: JSON.stringify({ orderId: assign.id, riderId }) });
      push(`Dispatched ${assign.id} to ${riders.find((r) => r.id === riderId)?.name ?? riderId}.`);
      setAssign(null);
      setRiderId("");
      setTick((t) => t + 1);
    } catch (e) {
      push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Dispatch failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const liveCols: Column<any>[] = [
    { key: "id", header: "Order", cell: (o) => <span className="font-mono text-xs font-bold text-brand-700">{o.id}</span> },
    { key: "route", header: "Route", cell: (o) => <span>{o.restaurantName} → {o.customerName}</span> },
    { key: "rider", header: "Rider", cell: (o) => <span>{o.riderName ?? "—"}</span>, hideBelow: "md" },
    { key: "eta", header: "Delivery ETA", cell: (o) => o.deliveryEta ? <span className="text-xs text-ink-400">{new Date(o.deliveryEta).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span> : "—", hideBelow: "lg" },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
  ];
  const readyCols: Column<any>[] = [
    { key: "id", header: "Order", cell: (o) => <span className="font-mono text-xs font-bold text-brand-700">{o.id}</span> },
    { key: "restaurant", header: "Restaurant", cell: (o) => o.restaurantName },
    { key: "customer", header: "Customer", cell: (o) => o.customerName, hideBelow: "md" },
    { key: "amount", header: "Total", cell: (o) => <span className="font-semibold">{formatNepaliRupees(o.total ?? 0)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "assign", header: "Dispatch", cell: (o) => (
        <button
          disabled={!free.length}
          onClick={() => { setAssign(o); setRiderId(o.riderId ?? ""); }}
          className="rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-500 disabled:opacity-40"
        >
          Assign
        </button>
      ) },
  ];

  return (
    <>
      <SectionHeader
        title="Dispatch board"
        sub={`${ready.length} orders ready to dispatch · ${free.length}/${riders.length} riders idle`}
        extra={<button onClick={() => setTick((t) => t + 1)} className="rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50">Refresh</button>}
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-sm">Ready to assign</CardTitle><CardDescription>Kitchen-finished delivery orders</CardDescription></CardHeader><CardContent><p className="font-display text-2xl font-bold text-brand-600">{ready.length}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">In transit</CardTitle><CardDescription>Assigned, picked up or on the way</CardDescription></CardHeader><CardContent><p className="font-display text-2xl font-bold text-ink-900">{live.length}</p></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm">Idle riders</CardTitle><CardDescription>Available to take a dispatch now</CardDescription></CardHeader><CardContent><p className="font-display text-2xl font-bold text-success">{free.length}</p></CardContent></Card>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Ready orders</CardTitle><CardDescription>Set rider ETAs on assignment</CardDescription></CardHeader>
          <CardContent className="p-0">
            <DataTable columns={readyCols} rows={ready} loading={loading} empty="No orders waiting for dispatch." />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Live deliveries</CardTitle><CardDescription>Currently on the road</CardDescription></CardHeader>
          <CardContent className="p-0">
            <DataTable columns={liveCols} rows={live} loading={loading} empty="No deliveries in transit." />
          </CardContent>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle>Rider availability</CardTitle><CardDescription>Status, load and average rating from live orders</CardDescription></CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {riders.map((r) => (
            <div key={r.id} className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${r.status === "ON_DELIVERY" ? "border-ink-100 bg-ink-50/60" : "border-green-200 bg-green-50/40"}`}>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">{r.name} <span className="text-[11px] font-normal text-ink-400">· {r.vehicleType}</span></p>
                <p className="text-xs text-ink-500">{r.status === "ON_DELIVERY" ? (r.activeOrder ? `On ${r.activeOrder.id}` : "On delivery") : "Idle"} · {r.deliveriesToday} today</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-ink-900">{r.rating ? r.rating.toFixed(1) : "—"} ★</p>
                <p className="text-[11px] text-ink-400">{r.deliveriesCompleted} completed</p>
              </div>
            </div>
          ))}
          {!loading && !riders.length && <p className="text-sm text-ink-400">No riders registered.</p>}
        </CardContent>
      </Card>

      {assign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/40 p-4" onClick={() => !busy && setAssign(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-bold text-ink-900">Dispatch {assign.id}</h3>
            <p className="mt-1 text-sm text-ink-500">{assign.restaurantName} → {assign.customerName} · {formatNepaliRupees(assign.total ?? 0)}</p>
            <label className="mt-4 block text-xs font-semibold uppercase tracking-wide text-ink-500">Assign to rider</label>
            <select value={riderId} onChange={(e) => setRiderId(e.target.value)} className="mt-1 w-full rounded-lg border border-ink-200 px-3 py-2 text-sm">
              <option value="">Select rider…</option>
              {free.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.vehicleType} ({r.deliveriesToday} today, {r.rating ? r.rating.toFixed(1) : "—"}★)</option>)}
            </select>
            {!free.length && <p className="mt-2 text-xs text-red-600">No idle riders available right now.</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setAssign(null)} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-500 hover:bg-ink-50">Cancel</button>
              <button disabled={!riderId || busy} onClick={doAssign} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-500 disabled:opacity-40">
                {busy ? "Dispatching…" : "Assign rider"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- Payouts ---------------- */

function PayoutsSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ riders: any[]; settlements: any[]; restaurants: any[] }>(`admin/payouts?t=${tick}`, `payouts-${tick}`);
  const [busy, setBusy] = React.useState(false);
  const restName = (id: string) => data?.restaurants.find((r) => r.id === id)?.name ?? id;

  const run = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ note: string }>("admin/payouts/run", { method: "POST", body: JSON.stringify({}) });
      push(res.note);
      setTick((t) => t + 1);
    } catch (e) {
      push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Payout run failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  const sCols: Column<any>[] = [
    { key: "id", header: "Settlement", cell: (s) => <span className="font-mono text-xs font-bold text-brand-700">{s.id}</span> },
    { key: "restaurantId", header: "Restaurant", cell: (s) => restName(s.restaurantId) },
    { key: "gmv", header: "GMV", cell: (s) => formatNepaliRupees(s.gmv ?? 0), align: "right" },
    { key: "commission", header: "Commission", cell: (s) => formatNepaliRupees(s.commission ?? 0), align: "right", hideBelow: "md" },
    { key: "net", header: "Net payout", cell: (s) => <span className="font-semibold text-success">{formatNepaliRupees(s.netPayout ?? 0)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (s) => <GenericStatusBadge status={s.status} tone={s.status === "PAID" ? "success" : s.status === "PROCESSING" ? "info" : "warning"} /> },
    { key: "due", header: "Cycle", cell: (s) => <span className="text-xs text-ink-400">{s.status === "PAID" ? `Paid ${timeAgo(s.paidAt)}` : `Due ${new Date(s.dueOn).toLocaleDateString()}`}</span>, hideBelow: "lg" },
  ];
  const rCols: Column<any>[] = [
    { key: "name", header: "Rider", cell: (r) => <span className="font-semibold text-ink-900">{r.name}</span> },
    { key: "vehicle", header: "Vehicle", cell: (r) => r.vehicleType ?? "—", hideBelow: "md" },
    { key: "today", header: "Today", cell: (r) => <span>{formatNepaliRupees(r.earningsToday ?? 0)}</span>, align: "right", hideBelow: "md" },
    { key: "wallet", header: "Wallet", cell: (r) => <span className="font-semibold">{formatNepaliRupees(r.walletBalance ?? 0)}</span>, align: "right" },
    { key: "rating", header: "Rating", cell: (r) => <Badge tone="success">{r.rating != null ? `${r.rating.toFixed(1)} ★` : "—"}</Badge>, align: "center", hideBelow: "md" },
    { key: "status", header: "Status", cell: (r) => <GenericStatusBadge status={r.status ?? "ACTIVE"} tone={r.status === "ON_DELIVERY" ? "info" : "success"} /> },
  ];
  return (
    <>
      <SectionHeader
        title="Payouts"
        sub="Per-restaurant settlements on the finance engine · rider balances live from wallets"
        extra={
          <button onClick={run} disabled={busy} className="rounded-lg bg-green-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-green-500 disabled:opacity-40">
            {busy ? "Running…" : "Run payout cycle"}
          </button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Restaurant settlements</CardTitle><CardDescription>1–2 weeks processed by scheduler, released on run</CardDescription></CardHeader>
          <CardContent className="p-0">
            <DataTable columns={sCols} rows={[...(data?.settlements ?? [])].sort((a, b) => (a.status === "PAID" ? 1 : 0) - (b.status === "PAID" ? 1 : 0) || a.dueOn.localeCompare(b.dueOn))} loading={loading} empty="No settlements yet." />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Rider wallets</CardTitle><CardDescription>Accrued trip payouts ready to withdraw</CardDescription></CardHeader>
          <CardContent className="p-0">
            <DataTable columns={rCols} rows={data?.riders ?? []} loading={loading} empty="No riders yet." />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

/* ---------------- Support ---------------- */

const TICKET_FLOW: Record<string, string[]> = {
  OPEN: ["ASSIGNED", "CLOSED"],
  ASSIGNED: ["IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["RESOLVED", "WAITING", "CLOSED"],
  WAITING: ["ASSIGNED", "IN_PROGRESS", "CLOSED"],
  RESOLVED: ["CLOSED"],
  CLOSED: [],
};

function SupportSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ tickets: any[] }>(`admin/support?t=${tick}`, `support-${tick}`);
  const [sel, setSel] = React.useState<string | null>(null);
  const [reply, setReply] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const tickets = data?.tickets ?? [];
  const active = tickets.filter((t) => !["RESOLVED", "CLOSED"].includes(t.status)).length;

  const act = async (t: any, patch: any) => {
    setBusy(true);
    try {
      await apiFetch<{ ticket: any }>("admin/tickets/update", {
        method: "POST",
        body: JSON.stringify({ ticketId: t.id, ...patch }),
      });
      setReply("");
      setTick(tick + 1);
    } catch {
      push("Update failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const selected = tickets.find((t) => t.id === sel) ?? null;

  return (
    <>
      <SectionHeader title="Support tickets" sub="Open → Assigned → In Progress → Waiting → Resolved → Closed" />
      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <KpiRow stats={[
          { label: "Open tickets", value: active },
          { label: "Total tickets", value: tickets.length },
        ]} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader><CardTitle>Queue</CardTitle><CardDescription>Select a ticket to act on it</CardDescription></CardHeader>
          <CardContent className="space-y-2 p-4">
            {loading && <Skeleton className="h-48 w-full" />}
            {!loading && tickets.length === 0 && <p className="py-10 text-center text-sm text-ink-400">No tickets.</p>}
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => setSel(t.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${sel === t.id ? "border-brand-300 bg-brand-50/50 ring-1 ring-brand-300" : "border-ink-100 hover:border-ink-200"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs ${t.priority === "HIGH" ? "text-danger" : t.priority === "LOW" ? "text-ink-400" : "text-amber-600"}`}>{t.id}</span>
                  <div className="flex items-center gap-1.5">
                    <GenericStatusBadge status={t.status} tone={t.status === "RESOLVED" || t.status === "CLOSED" ? "success" : t.status === "WAITING" ? "warning" : "brand"} />
                    <Badge tone={t.priority === "HIGH" ? "danger" : t.priority === "LOW" ? "neutral" : "warning"}>{t.priority}</Badge>
                  </div>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-ink-900">{t.subject}</p>
                <p className="truncate text-xs text-ink-400">{t.customerName ?? t.customerId ?? "Guest"} · {t.category} · {t.replies.length + 1} msgs · {timeAgo(t.updatedAt)}</p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{selected ? `#${selected.id}` : "Ticket detail"}</CardTitle><CardDescription>{selected ? `${selected.subject} — ${selected.category}` : "Pick a ticket on the left to triage it"}</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {selected && (
              <>
                <p className="rounded-xl bg-cream/70 px-3 py-2 text-sm text-ink-700">{selected.description}</p>
                <div className="space-y-2">
                  {(selected.replies ?? []).map((r: any, i: number) => (
                    <div key={i} className={`rounded-xl px-3 py-2 text-sm text-ink-700 ${r.author === "Foodailo team" ? "bg-brand-50/80" : "bg-ink-50"}`}>
                      <p className="text-[11px] font-bold text-ink-600">{r.author} · {timeAgo(r.at)}</p>
                      <p className="mt-0.5">{r.text}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 border-t border-ink-100 pt-3">
                  {(TICKET_FLOW[selected.status] ?? []).map((s) => (
                    <Button key={s} size="sm" variant={s === "RESOLVED" || s === "CLOSED" ? "outline" : "primary"} disabled={busy} onClick={() => act(selected, { status: s })}>{s}</Button>
                  ))}
                  {selected.status !== "CLOSED" && (
                    <select
                      value={selected.priority}
                      onChange={(e) => act(selected, { priority: e.target.value })}
                      className="ml-auto h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs font-medium outline-none focus:border-brand-400"
                    >
                      <option value="LOW">LOW</option><option value="MEDIUM">MEDIUM</option><option value="HIGH">HIGH</option>
                    </select>
                  )}
                </div>

                {selected.status !== "CLOSED" && (
                  <div className="flex gap-2">
                    <input
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder="Reply to the customer…"
                      className="h-10 flex-1 rounded-xl border border-ink-200 px-3 text-sm outline-none focus:border-brand-400"
                    />
                    <Button size="sm" disabled={busy || !reply.trim()} onClick={() => act(selected, { reply })}>Send</Button>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

/* ---------------- Reviews ---------------- */

const REVIEW_FLOW: Record<string, string[]> = {
  PENDING: ["PUBLISHED", "HIDDEN"],
  PUBLISHED: ["HIDDEN", "FLAGGED"],
  FLAGGED: ["PUBLISHED", "HIDDEN"],
  HIDDEN: ["PUBLISHED"],
};

function ReviewsSection() {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ reviews: any[]; stats: any }>(`admin/reviews?t=${tick}`, `reviews-${tick}`);
  const [busy, setBusy] = React.useState(false);
  const reviews = data?.reviews ?? [];
  const hidden = reviews.filter((r) => r.status === "HIDDEN").length;
  const flagged = reviews.filter((r) => r.status === "FLAGGED").length;
  const pending = reviews.filter((r) => r.status === "PENDING").length;

  const moderate = async (r: any, status: string) => {
    setBusy(true);
    try {
      await apiFetch("admin/reviews/update", { method: "POST", body: JSON.stringify({ reviewId: r.id, status }) });
      push(`${status === "HIDDEN" ? "Hidden" : status === "PUBLISHED" ? "Published" : "Flagged"} review ${r.id}.`);
      setTick(tick + 1);
    } catch {
      push("Moderation failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const cols: Column<any>[] = [
    { key: "restaurant", header: "Restaurant", cell: (r) => <span className="font-semibold text-ink-900">{r.restaurantName ?? r.restaurantId}</span> },
    { key: "customer", header: "Customer", cell: (r) => <span>{r.customerName ?? r.customerId}</span>, hideBelow: "md" },
    { key: "rating", header: "Rating", cell: (r) => { const v = Math.round((r.foodRating + (r.restaurantRating ?? r.foodRating) + (r.deliveryRating ?? r.foodRating)) / 3 || r.foodRating || 0); return <Badge tone={v >= 4 ? "success" : v >= 3 ? "warning" : "danger"}>{v} ★</Badge>; }, align: "center" },
    { key: "comment", header: "Comment", cell: (r) => <span className="line-clamp-1 text-ink-500">{r.comment ?? r.text ?? "—"}</span> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={r.status === "PUBLISHED" ? "success" : r.status === "HIDDEN" ? "neutral" : r.status === "FLAGGED" ? "danger" : "warning"}>{r.status ?? "PUBLISHED"}</Badge>, align: "center" },
    { key: "actions", header: "Moderate", cell: (r) => (
        <div className="flex items-center gap-1">
          {(REVIEW_FLOW[r.status ?? "PUBLISHED"] ?? []).map((s) => (
            <button key={s} onClick={() => moderate(r, s)} disabled={busy}
              className={`rounded-md px-2 py-1 text-[11px] font-bold transition disabled:opacity-40 ${s === "HIDDEN" ? "bg-ink-100 text-ink-700 hover:bg-ink-200" : s === "PUBLISHED" ? "bg-green-50 text-success hover:bg-green-100" : "bg-red-50 text-danger hover:bg-red-100"}`}>
              {s === "PUBLISHED" ? "Publish" : s === "HIDDEN" ? "Hide" : "Flag"}
            </button>
          ))}
        </div>
      ) },
  ];
  return (
    <>
      <SectionHeader title="Reviews & ratings" sub="Publish, flag or hide reviews — hidden ones drop out of restaurant ratings instantly" />
      <div className="mb-4 grid gap-3 lg:grid-cols-3">
        <KpiRow stats={[
          { label: "Reviews", value: reviews.length },
          { label: "Pending / flagged", value: pending + flagged },
          { label: "Hidden", value: hidden },
        ]} />
      </div>
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={reviews} loading={loading} empty="No reviews." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Audit ---------------- */

function AuditSection() {
  const { data, loading } = useFetch<{ logs: any[] }>("admin/audit", "audit");
  const cols: Column<any>[] = [
    { key: "at", header: "When", cell: (l) => <span className="font-mono text-xs text-ink-500">{formatDateTime(l.at ?? l.createdAt)}</span> },
    { key: "actor", header: "Actor", cell: (l) => l.actor ?? l.userId ?? "system", hideBelow: "md" },
    { key: "action", header: "Action", cell: (l) => <GenericStatusBadge status={l.action ?? l.event} tone="info" /> },
    { key: "entity", header: "Entity", cell: (l) => <span className="font-mono text-xs text-ink-600">{l.entity ?? l.target ?? "—"}</span>, hideBelow: "md" },
    { key: "detail", header: "Detail", cell: (l) => <span className="line-clamp-1 text-ink-500">{l.detail ?? l.note ?? "—"}</span> },
  ];
  return (
    <>
      <SectionHeader title="Audit log" sub="Every privileged action is recorded" />
      <Card>
        <CardContent className="p-0">
          <DataTable columns={cols} rows={data?.logs ?? []} loading={loading} empty="No audit logs." />
        </CardContent>
      </Card>
    </>
  );
}

/* ---------------- Corporate ---------------- */

function CorporateSection() {
  const { data, loading } = useFetch<{ corporate: any }>("admin/corporate", "corporate");
  const c = data?.corporate;
  return (
    <>
      <SectionHeader title="Corporate accounts" sub="Company feeding programs, employee wallets and monthly invoices" />
      {loading ? <Skeleton className="h-40 w-full" /> : c && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MiniStat label="Company" value={c.account?.name ?? "—"} />
          <MiniStat label="Employees" value={formatNumber(c.employees?.length ?? 0)} />
          <MiniStat label="Monthly spend" value={formatNepaliRupees(c.monthlySpend ?? 0)} />
          <MiniStat label="Avg meal" value={formatNepaliRupees(c.avgMeal ?? 0)} />
        </div>
      )}
    </>
  );
}

/* ---------------- Analytics ---------------- */

function AnalyticsSection() {
  const { data, loading } = useFetch<{ analytics: any }>("admin/analytics", "analytics2");
  return (
    <>
      <SectionHeader title="Full analytics" sub="Trends, customers and category performance" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Revenue trend</CardTitle></CardHeader>
          <CardContent><AreaChart data={data?.analytics?.revenueTrend ?? []} valuePrefix="Rs " /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Customer growth</CardTitle></CardHeader>
          <CardContent><AreaChart data={data?.analytics?.customerGrowth ?? []} color="#16A34A" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Orders per hour</CardTitle></CardHeader>
          <CardContent><BarChart data={data?.analytics?.hourDistribution ?? []} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Category performance</CardTitle></CardHeader>
          <CardContent><DonutChart data={data?.analytics?.categoryPerformance ?? []} size={170} /><Legend data={data?.analytics?.categoryPerformance ?? []} /></CardContent>
        </Card>
      </div>
      {loading && <Skeleton className="mt-4 h-32 w-full" />}
    </>
  );
}

/* ---------------- Settings ---------------- */

function SettingsSection() {
  const { data, loading } = useFetch<{ settings: any; plans: any[]; zones: any[]; cities: string[]; corporate: any[] }>("admin/settings", "settings");
  const s = data?.settings;
  const addr = s?.discovery?.address ?? {};
  const addrStr = [addr.address, addr.city, addr.state].filter(Boolean).join(", ") || (s?.support?.contactPhone ? `Phone ${s.support.contactPhone}` : "Not configured");
  return (
    <>
      <SectionHeader title="Settings" sub="Platform-wide configuration — editable from here in production" />
      {loading ? <Skeleton className="h-40 w-full" /> : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Brand & discovery</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="flex justify-between"><span className="text-ink-400">Name</span><span className="font-semibold text-ink-900">{s?.discovery?.name ?? "Foodailo"}</span></p>
              <p className="flex justify-between"><span className="text-ink-400">Tagline</span><span className="font-semibold text-ink-900">{s?.discovery?.tagline ?? "—"}</span></p>
              <p className="flex justify-between"><span className="text-ink-400">Address</span><span className="text-right font-semibold text-ink-900">{addrStr}</span></p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Trust stats</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="flex justify-between"><span className="text-ink-400">Cities</span><span className="font-semibold text-ink-900">{s?.trustStats?.cities ?? "—"}</span></p>
              <p className="flex justify-between"><span className="text-ink-400">Restaurants</span><span className="font-semibold text-ink-900">{s?.trustStats?.restaurants ?? "—"}</span></p>
              <p className="flex justify-between"><span className="text-ink-400">Orders</span><span className="font-semibold text-ink-900">{formatNumber(s?.trustStats?.orders ?? 0)}</span></p>
              <p className={s?.trustStats?.configured ? "rounded-lg bg-green-50 px-2 py-1.5 text-xs text-green-700" : "rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800"}>
                {s?.trustStats?.configured ? "Live platform statistics — same numbers as the public trust bar." : "Demo placeholders — connect a real backend to publish numbers."}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Region & plans</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-xs text-ink-400">Cities: <span className="font-medium text-ink-800">{(data?.cities ?? []).join(", ") || "—"}</span></p>
              <p className="text-xs text-ink-400">Plans: <span className="font-medium text-ink-800">{(data?.plans ?? []).map((p) => p.name).join(", ") || "—"}</span></p>
              <p className="text-xs text-ink-400">Zones: <span className="font-medium text-ink-800">{(data?.zones ?? []).length}</span></p>
              <p className="text-xs text-ink-400">Corporate accounts: <span className="font-medium text-ink-800">{(data?.corporate ?? []).length}</span></p>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

/* ---------------- Mini ---------------- */

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className="mt-1 font-display text-lg font-bold text-ink-900">{value}</p>
    </Card>
  );
}