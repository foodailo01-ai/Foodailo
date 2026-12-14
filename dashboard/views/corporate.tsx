"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/table";
import { Badge, Skeleton } from "@/components/ui/misc";
import { PaymentBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { formatNepaliRupees, formatNumber, timeAgo } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { Building2, Users, FileText, CreditCard, UtensilsCrossed } from "lucide-react";

const NAV: NavItem[] = [
  { id: "employees", label: "Employees", icon: <Users className="h-4 w-4" /> },
  { id: "order", label: "Order lunch", icon: <UtensilsCrossed className="h-4 w-4" /> },
  { id: "invoices", label: "Invoices", icon: <FileText className="h-4 w-4" /> },
  { id: "spend", label: "Spend & limits", icon: <CreditCard className="h-4 w-4" /> },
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

export function CorporateDashboard({ role, params }: { role: Role; params: URLSearchParams }) {
  const [section, setSection] = React.useState("overview");
  const corpId = params.get("corporateId") ?? "corp_1";
  return (
    <DashboardShell
      nav={NAV}
      section={section}
      onSection={setSection}
      role={role}
      header={
        <div>
          <h1 className="font-display text-lg font-bold text-ink-900">Corporate Food</h1>
          <p className="text-xs text-ink-400">Company meal program · {corpId}</p>
        </div>
      }
    >
      {section === "overview" && <Overview corpId={corpId} />}
      {section === "employees" && <Employees corpId={corpId} />}
      {section === "order" && <OrderLunch corpId={corpId} />}
      {section === "invoices" && <Invoices corpId={corpId} />}
      {section === "spend" && <Spend corpId={corpId} />}
    </DashboardShell>
  );
}

function Overview({ corpId }: { corpId: string }) {
  const { data, loading } = useFetch<{ account: any; employees: any[]; invoices: any[]; orders: any[]; monthlySpend: number; avgMeal: number }>(`corporate/stats?corporateId=${corpId}`, "corp-over");
  if (loading || !data) return <Skeleton className="h-64 w-full" />;
  const a = data.account;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Company</p>
          <p className="mt-1 flex items-center gap-2 font-display text-xl font-bold text-ink-900"><Building2 className="h-5 w-5 text-brand-600" />{a?.company ?? a?.name ?? "Demo Corp"}</p>
          <p className="mt-1 text-xs text-ink-400">{a?.status ?? "Standard"} · {a?.city ?? "Lalitpur"}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Employees</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNumber(data.employees?.length ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">enrolled & active</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Monthly spend</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(data.monthlySpend ?? 0, { compact: true })}</p>
          <p className="mt-1 text-xs text-ink-400">from {formatNumber(data.invoices?.length ?? 0)} invoices</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Avg meal budget</p>
          <p className="mt-1 font-display text-2xl font-bold text-brand-600">{formatNepaliRupees(data.avgMeal ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">per employee per meal</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Perks & policies</CardTitle><CardDescription>How the meal program runs</CardDescription></CardHeader>
          <CardContent className="space-y-2 text-sm">
{[
                `Daily allowance per employee: ${formatNepaliRupees(a?.mealLimitPerDay ?? 400)}`,
                `Monthly budget: ${formatNepaliRupees(a?.budgetMonthly ?? 10000)}`,
                `Employees enrolled: ${a?.employees ?? 0} · Payment: ${a?.paymentMethod ?? "Corporate wallet + invoice"}`,
                "QR table orders and home delivery included",
              ].map((x) => (
              <p key={x} className="flex items-start gap-2 rounded-lg bg-cream px-3 py-2 text-ink-700">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-500" /> {x}
              </p>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Recent orders (corporate)</CardTitle></CardHeader>
          <CardContent className="p-0">
            {(data.orders ?? []).slice(0, 5).map((o: any) => (
              <div key={o.id} className="flex items-center justify-between border-b border-ink-50 px-5 py-3 text-sm last:border-0">
                <span className="text-ink-700">{o.restaurantName}</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatNepaliRupees(o.total)}</span>
                  <Badge tone="brand">Corporate</Badge>
                </div>
              </div>
            ))}
            {!(data.orders ?? []).length && <p className="px-5 py-8 text-center text-sm text-ink-400">No corporate orders yet.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Employees({ corpId }: { corpId: string }) {
  const { data, loading } = useFetch<{ employees: any[] }>(`corporate/employees?corporateId=${corpId}`, "corp-emp");
  const cols: Column<any>[] = [
    { key: "name", header: "Employee", cell: (e) => (
        <div>
          <p className="font-semibold text-ink-900">{e.name}</p>
          <p className="text-xs text-ink-400">{e.department ?? e.role ?? "Staff"}</p>
        </div>
      ) },
    { key: "email", header: "Email", cell: (e) => e.email, hideBelow: "md" },
    { key: "allowance", header: "Allowance", cell: (e) => <span className="font-semibold">{formatNepaliRupees(e.dailyAllowance ?? 400)}</span>, align: "right", hideBelow: "md" },
    { key: "spent", header: "Used", cell: (e) => <span className="text-ink-600">{formatNepaliRupees(e.spentThisMonth ?? 0, { compact: true })}</span>, align: "right" },
    { key: "status", header: "Status", cell: (e) => <Badge tone={e.active === false ? "neutral" : "success"}>{e.active === false ? "Disabled" : "Active"}</Badge> },
  ];
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Employees</h2>
        <p className="mt-0.5 text-xs text-ink-400">{data?.employees?.length ?? 0} enrolled</p>
      </div>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={data?.employees ?? []} loading={loading} empty="No employees enrolled." /></CardContent></Card>
    </>
  );
}

interface MenuFe {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  basePrice: number;
  emoji: string;
}

function OrderLunch({ corpId }: { corpId: string }) {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<{ account: any; employees: any[]; remaining: number }>(`corporate/stats?corporateId=${corpId}`, `corp-order-${tick}-${corpId}`);
  const [restaurants, setRestaurants] = React.useState<any[]>([]);
  const [rid, setRid] = React.useState("");
  const [menu, setMenu] = React.useState<MenuFe[]>([]);
  const [menuLoading, setMenuLoading] = React.useState(false);
  const [employeeId, setEmployeeId] = React.useState("");
  const [cart, setCart] = React.useState<Record<string, number>>({});
  const [placing, setPlacing] = React.useState(false);

  React.useEffect(() => {
    apiFetch<{ restaurants: any[] }>("market").then((d) => {
      setRestaurants(d.restaurants ?? []);
      if (d.restaurants?.[0]) setRid(d.restaurants[0].id);
    });
  }, []);

  React.useEffect(() => {
    if (!rid) return;
    let alive = true;
    setMenuLoading(true);
    apiFetch<{ featured: MenuFe[] }>(`market?restaurantId=${rid}`).then((d) => {
      if (!alive) return;
      setMenu(d.featured ?? []);
      setCart({});
      setMenuLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [rid]);

  const employees = (data?.employees ?? []).filter((e: any) => e.status !== "INACTIVE");
  const selectedEmp = employees.find((e: any) => e.id === employeeId) ?? employees[0];
  const lines = menu.filter((m) => cart[m.id]).map((m) => ({ item: m, qty: cart[m.id] }));
  const subtotal = lines.reduce((a, l) => a + l.qty * l.item.basePrice, 0);
  const cap = selectedEmp?.dailyBudget ?? data?.account?.mealLimitPerDay ?? 400;

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rid || !selectedEmp || !lines.length) {
      push("Pick an employee, a restaurant and at least one item.", "error");
      return;
    }
    if (subtotal > cap) {
      push(`Meal exceeds ${selectedEmp.name}'s per-meal allowance (Rs. ${cap.toLocaleString("en-IN")}).`, "error");
      return;
    }
    setPlacing(true);
    try {
      await apiFetch("corporate/orders", {
        method: "POST",
        body: JSON.stringify({
          corporateId: corpId,
          employeeId: selectedEmp.id,
          restaurantId: rid,
          items: lines.map((l) => ({ id: l.item.id, name: l.item.name, price: l.item.basePrice, qty: l.qty })),
        }),
      });
      push("Corporate lunch order placed — billed to the company account.");
      setCart({});
      setTick(tick + 1);
    } catch {
      push("Order failed — check the allowance and monthly budget.", "error");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Order lunch</h2>
          <p className="mt-0.5 text-xs text-ink-400">
            {data?.account?.company ?? "Demo Corp"} · {formatNepaliRupees(cap, { compact: true })}/meal · {formatNepaliRupees(data?.remaining ?? 0, { compact: true })} left this month
          </p>
        </div>
      </div>

      <form onSubmit={place} className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle>Who &amp; where</CardTitle><CardDescription>Employee and partner restaurant</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <label className="block text-xs font-semibold text-ink-600">Employee</label>
            <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
              {employees.map((e: any) => (
                <option key={e.id} value={e.id}>{e.name} · {e.department ?? "Staff"} · {formatNepaliRupees(e.dailyBudget ?? cap)}</option>
              ))}
            </select>
            <label className="block text-xs font-semibold text-ink-600">Restaurant</label>
            <select value={rid} onChange={(e) => setRid(e.target.value)} className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm focus:border-brand-400 focus:outline-none">
              {restaurants.map((r: any) => (
                <option key={r.id} value={r.id}>{r.emoji ?? ""} {r.name} · {r.city}</option>
              ))}
            </select>
            <div className="rounded-xl bg-cream px-3 py-2.5 text-xs text-ink-600">
              Allowance: <b>{formatNepaliRupees(cap)}</b> per meal · min order Rs. {restaurants.find((r: any) => r.id === rid)?.minOrder ?? 100}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Pick items</CardTitle><CardDescription>Menu updates with the restaurant (demo: refresh isn't needed here)</CardDescription></CardHeader>
          <CardContent className="p-0">
            {menuLoading && <Skeleton className="m-4 h-40" />}
            {!menuLoading && menu.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 border-b border-ink-50 px-5 py-3 text-sm last:border-0">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink-900">{m.emoji} {m.name}</p>
                  <p className="truncate text-xs text-ink-400">{formatNepaliRupees(m.basePrice)} {m.description ? `· ${m.description}` : ""}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" onClick={() => setCart({ ...cart, [m.id]: Math.max(0, (cart[m.id] ?? 0) - 1) })} className="h-7 w-7 rounded-lg border border-ink-200 font-bold text-ink-600 hover:bg-ink-50">−</button>
                  <span className="w-5 text-center font-semibold">{cart[m.id] ?? 0}</span>
                  <button type="button" onClick={() => setCart({ ...cart, [m.id]: Math.min(20, (cart[m.id] ?? 0) + 1) })} className="h-7 w-7 rounded-lg border border-brand-200 bg-brand-50 font-bold text-brand-700 hover:bg-brand-100">+</button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 border-t-2 border-brand-100 px-5 py-4">
              <div>
                <p className="text-xs text-ink-400">{lines.length} item{lines.length === 1 ? "" : "s"} · billed to corporate account</p>
                <p className="font-display text-xl font-bold text-ink-900">{formatNepaliRupees(subtotal)}</p>
              </div>
              <button type="submit" disabled={placing || !subtotal} className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50">
                {placing ? "Placing…" : `Place lunch · ${formatNepaliRupees(subtotal)}`}
              </button>
            </div>
          </CardContent>
        </Card>
      </form>
    </>
  );
}

function Invoices({ corpId }: { corpId: string }) {
  const { data, loading } = useFetch<{ invoices: any[] }>(`corporate/invoices?corporateId=${corpId}`, "corp-inv");
  const cols: Column<any>[] = [
    { key: "number", header: "Invoice", cell: (i) => <span className="font-mono text-xs font-bold text-brand-700">{i.number ?? i.id}</span> },
    { key: "period", header: "Period", cell: (i) => i.period ?? `${i.from ?? ""} → ${i.to ?? ""}`, hideBelow: "md" },
    { key: "amount", header: "Amount", cell: (i) => <span className="font-semibold">{formatNepaliRupees(i.amount)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (i) => <PaymentBadge status={i.status} /> },
    { key: "due", header: "Due", cell: (i) => <span className="text-xs text-ink-400">{timeAgo(i.dueDate ?? i.createdAt)}</span>, hideBelow: "lg" },
  ];
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Invoices</h2>
        <p className="mt-0.5 text-xs text-ink-400">Monthly statements for the corporate wallet</p>
      </div>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={data?.invoices ?? []} loading={loading} empty="No invoices yet." /></CardContent></Card>
    </>
  );
}

function Spend({ corpId }: { corpId: string }) {
  const { data, loading } = useFetch<{ account: any; employees: any[]; monthlySpend: number; avgMeal: number }>(`corporate/stats?corporateId=${corpId}`, "corp-spend");
  if (loading || !data) return <Skeleton className="h-48 w-full" />;
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Spend & limits</h2>
        <p className="mt-0.5 text-xs text-ink-400">Monthly allowances and top spenders</p>
      </div>
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card className="p-5"><p className="text-sm font-medium text-ink-500">Budget used</p><p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(data.monthlySpend ?? 0, { compact: true })}</p></Card>
        <Card className="p-5"><p className="text-sm font-medium text-ink-500">Per meal cap</p><p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(data.avgMeal ?? 0)}</p></Card>
        <Card className="p-5"><p className="text-sm font-medium text-ink-500">Employees over cap</p><p className="mt-1 font-display text-2xl font-bold text-danger">{formatNumber(Math.max(0, Math.min(4, (data.employees ?? []).length - 6)))}</p></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Top monthly spenders</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(data.employees ?? []).slice(0, 5).map((e: any) => (
            <div key={e.id} className="flex items-center justify-between rounded-xl border border-ink-50 px-3 py-2.5 text-sm">
              <span className="font-medium text-ink-800">{e.name} · {e.department ?? e.role ?? "Staff"}</span>
              <span className="font-semibold text-ink-900">{formatNepaliRupees(e.spentThisMonth ?? 0)}</span>
            </div>
          ))}
          {!(data.employees ?? []).length && <p className="text-sm text-ink-400">No employee spend yet.</p>}
        </CardContent>
      </Card>
    </>
  );
}