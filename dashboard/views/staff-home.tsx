"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { apiFetch, readClientSession } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { formatNepaliRupees } from "@/lib/utils";
import { KitchenDashboardView } from "@/components/dashboard/views/staff-kitchen";
import { CashierDashboardView } from "@/components/dashboard/views/staff-cashier";
import {
  ShoppingCart, Wallet, Bike, Clock, Star, Users as UsersIcon, CheckCircle2, ChevronRight, QrCode,
} from "lucide-react";

const PRIORITY_TONE: Record<string, "danger" | "warning" | "info" | "neutral"> = { High: "danger", Medium: "warning", Low: "info" };

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

function initials(name: string) {
  return (name ?? "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export function StaffPersonalDashboard() {
  const router = useRouter();
  const [data, setData] = React.useState<any>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [tasks, setTasks] = React.useState<any[] | null>(null);

  React.useEffect(() => {
    apiFetch<any>("restaurant/staff/home")
      .then((d) => {
        setData(d);
        setTasks(d.tasks);
      })
      .catch((e: any) => setErr(e?.message ?? "Could not load your dashboard."));
  }, []);

  const redirect = (section: string) => {
    const rid = data?.restaurant?.id ?? "";
    router.push(`/dashboard/restaurant?restaurantId=${rid}&section=${section}`);
  };

  if (err) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <Card>
          <CardHeader><CardTitle>Dashboard unavailable</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-red-500">{err}</p>
            <Button className="mt-4" href="/dashboard/restaurant">Open restaurant workspace</Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="min-h-screen bg-cream p-6">
        <div className="mx-auto max-w-6xl space-y-4">
          <Skeleton className="h-28 w-full rounded-3xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
        </div>
      </div>
    );
  }

  const s = data.staff;
  const o = data.overview ?? {};
  const stats = [
    { label: "Orders", value: String(o.orders ?? 0), icon: <ShoppingCart className="h-5 w-5" />, tone: "bg-blue-50 text-blue-600" },
    { label: "Sales", value: formatNepaliRupees(o.sales ?? 0), icon: <Wallet className="h-5 w-5" />, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Deliveries", value: String(o.deliveries ?? 0), icon: <Bike className="h-5 w-5" />, tone: "bg-amber-50 text-amber-600" },
    { label: "Pending Orders", value: String(o.pendingOrders ?? 0), icon: <Clock className="h-5 w-5" />, tone: "bg-orange-50 text-orange-600" },
    { label: "Reviews", value: String(o.reviews ?? 0), icon: <Star className="h-5 w-5" />, tone: "bg-purple-50 text-purple-600" },
    { label: "Staff Present", value: `${o.staffPresent ?? 0}/${o.staffTotal ?? 0}`, icon: <UsersIcon className="h-5 w-5" />, tone: "bg-rose-50 text-rose-600" },
  ];

  const completed = (id: string) => tasks?.find((t) => t.id === id)?.status === "Completed";
  const toggle = (id: string) =>
    setTasks((prev) =>
      prev?.map((t) => (t.id === id ? { ...t, status: t.status === "Completed" ? "Pending" : "Completed" } : t)) ?? prev,
    );

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
          <div className="flex items-center gap-4">
            {s.profilePhoto ? (
              <img src={`/api/restaurant/staff/image?staffId=${s.id}`} alt={s.name} className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">{initials(s.name)}</span>
            )}
            <div>
              <h1 className="font-display text-xl font-bold text-ink-900">
                {greeting()}, {s.name?.split(" ")[0]} 👋
              </h1>
              <p className="mt-1 text-sm text-ink-500">
                <span className="font-semibold text-ink-800">{data.roleDef?.title ?? s.position}</span>
                {data.restaurant ? ` • ${data.restaurant.name}` : ""}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="brand">{s.status}</Badge>
            <Button variant="ghost" onClick={() => redirect("orders")}>
              Restaurant workspace
            </Button>
          </div>
        </header>

        <div className="mt-6">
          {data.kind === "kitchen" ? <KitchenDashboardView data={data} redirect={redirect} /> : data.kind === "cashier" ? (
            <CashierDashboardView data={data} redirect={redirect} />
          ) : (
            <>
              <section className="mt-6">
          <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-ink-500">Today's Overview</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((st) => (
              <div key={st.label} className="flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${st.tone}`}>{st.icon}</span>
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-ink-400">{st.label}</p>
                  <p className="text-lg font-bold text-ink-900">{st.value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-ink-500">Quick Actions</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.restaurant?.id ? (
              <a href={`/attend?restaurantId=${data.restaurant.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-left text-sm font-semibold text-brand-800 shadow-card transition hover:border-brand-400 hover:bg-brand-100">
                <span className="flex min-w-0 items-center gap-2.5"><QrCode className="h-4 w-4 shrink-0" /> QR attendance · clock in/out</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-brand-500" />
              </a>
            ) : null}
            {data.quickActions?.map((a: any) => (
              <button
                key={a.id}
                disabled={!a.granted}
                onClick={() => redirect(a.section)}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  a.granted ? "border-ink-100 bg-white text-ink-800 shadow-card hover:border-brand-300 hover:bg-brand-50" : "cursor-not-allowed border-ink-100 bg-ink-50 text-ink-300"
                }`}
              >
                {a.label}
                {a.granted ? <ChevronRight className="h-4 w-4 text-brand-500" /> : <span className="text-[10px] font-bold uppercase text-ink-300">Locked</span>}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink-500">Today's Tasks</h2>
            <span className="text-xs text-ink-400">{tasks?.filter(completed).length ?? 0}/{tasks?.length ?? 0} done</span>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-ink-100">
                {tasks?.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <button onClick={() => toggle(t.id)} title="Toggle status">
                      {completed(t.id) ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <span className="inline-block h-5 w-5 rounded-full border-2 border-ink-200" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold ${completed(t.id) ? "text-ink-400 line-through" : "text-ink-900"}`}>{t.label}</p>
                      <p className="text-[11px] text-ink-400">{t.note}</p>
                    </div>
                    <Badge tone={PRIORITY_TONE[t.priority] ?? "neutral"}>{t.priority}</Badge>
                    <Badge tone={completed(t.id) ? "success" : "warning"}>{t.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
            </>
          )}
      </div>
      </div>
    </div>
  );
}