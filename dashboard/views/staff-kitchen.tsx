"use client";

import * as React from "react";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { KitchenDisplay } from "@/components/dashboard/views/kitchen-display";
import { RecipesSection, Inventory, Reviews } from "@/components/dashboard/views/restaurant";
import { WastageSection } from "@/components/dashboard/views/restaurant-wastage";
import { ExpensesSection } from "@/components/dashboard/views/restaurant-expenses";
import { StaffHubSection } from "@/components/dashboard/views/restaurant-staffhub";
import { Modal } from "@/components/ui/modal";
import { buildReportPdf, downloadPdf } from "@/lib/pdf";
import {
  ChefHat, ClipboardList, BookOpen, Package, AlertTriangle, Trash2,
  Wallet, Star, Users, BarChart3, ArrowLeft, RefreshCw, Check, Play,
  Share2, Download, Copy, Send, BellRing, StickyNote,
} from "lucide-react";

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark";
const QUEUE_TONE: Record<string, Tone> = { Preparing: "info", Cooking: "warning", Ready: "success" };

type KitchenSection =
  | "overview" | "kitchen" | "recipes" | "inventory" | "low-stock"
  | "wastage" | "expenses" | "quality" | "staff" | "report";

const MODULES: { id: KitchenSection; label: string; emoji: string; desc: string }[] = [
  { id: "kitchen", label: "Kitchen Orders", emoji: "🍳", desc: "Live tickets & actions" },
  { id: "kitchen", label: "Production Queue", emoji: "📋", desc: "Prep, cook, ready flow" },
  { id: "recipes", label: "Recipe / SOP", emoji: "📖", desc: "Recipes & portions" },
  { id: "inventory", label: "Ingredient Stock", emoji: "📦", desc: "Stock & purchases" },
  { id: "low-stock", label: "Low Stock", emoji: "⚠️", desc: "Items below reorder" },
  { id: "wastage", label: "Wastage", emoji: "🗑️", desc: "Log & track waste" },
  { id: "expenses", label: "Kitchen Expenses", emoji: "💸", desc: "Kitchen spend log" },
  { id: "quality", label: "Food Quality", emoji: "⭐", desc: "Reviews & feedback" },
  { id: "staff", label: "Kitchen Staff", emoji: "👨‍🍳", desc: "Team & attendance" },
  { id: "report", label: "Kitchen Report", emoji: "📊", desc: "Insights & performance" },
];

const SECTION_LABEL: Record<KitchenSection, string> = {
  overview: "Kitchen overview",
  kitchen: "Kitchen orders / production queue",
  recipes: "Recipe / SOP",
  inventory: "Ingredient stock",
  "low-stock": "Low stock",
  wastage: "Wastage",
  expenses: "Kitchen expenses",
  quality: "Food quality & reviews",
  staff: "Kitchen staff",
  report: "Kitchen report",
};

export function KitchenDashboardView({ data, redirect }: { data: any; redirect: (section: string) => void }) {
  const { push } = useToast();
  const rid: string = data?.restaurant?.id ?? "";
  const [section, setSection] = React.useState<KitchenSection>("overview");
  const [local, setLocal] = React.useState(data);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);

  React.useEffect(() => { setLocal(data); }, [data]);

  const refresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const d = await apiFetch<any>("restaurant/staff/home");
      setLocal(d);
    } catch {
      push("Could not refresh kitchen data.", "error");
    } finally {
      setRefreshing(false);
    }
  }, [push]);

  const k = local?.kitchen ?? {};
  const o = k.overview ?? {};
  const stats: { label: string; value: string; tone: string }[] = [
    { label: "Today's Orders", value: String(o.todayOrders ?? 0), tone: "bg-blue-50 text-blue-600" },
    { label: "Preparing", value: String(o.preparing ?? 0), tone: "bg-sky-50 text-sky-600" },
    { label: "Cooking", value: String(o.cooking ?? 0), tone: "bg-amber-50 text-amber-600" },
    { label: "Ready", value: String(o.ready ?? 0), tone: "bg-emerald-50 text-emerald-600" },
    { label: "Completed", value: String(o.completed ?? 0), tone: "bg-green-50 text-green-700" },
    { label: "Kitchen Issues", value: String(o.issues ?? 0), tone: (o.issues ?? 0) > 0 ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700" },
  ];

  const act = async (orderId: string, status: string | string[]) => {
    const steps = Array.isArray(status) ? status : [status];
    setBusy(orderId);
    try {
      for (const step of steps) {
        await apiFetch("restaurant/orders/status", { method: "POST", body: JSON.stringify({ orderId, status: step }) });
      }
      push(`Order ${String(orderId).replace("ORD-", "FD")} updated.`);
      await refresh();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update order.", "error");
    } finally {
      setBusy(null);
    }
  };

  const queueColumns: Column<any>[] = [
    { key: "order", header: "Order", cell: (r) => <span className="font-mono text-xs font-bold text-ink-900">{r.order}</span> },
    { key: "items", header: "Items", cell: (r) => <span className="text-xs text-ink-600">{r.items}</span> },
    { key: "qty", header: "Qty", cell: (r) => <span className="text-xs font-bold text-ink-800">{r.qty}</span> },
    { key: "status", header: "Status", cell: (r) => <Badge tone={QUEUE_TONE[r.status] ?? "neutral"}>{r.status}</Badge> },
    {
      key: "action", header: "Action", cell: (r) => (
        <div className="flex items-center gap-1.5">
          {r.status === "Preparing" && (
            <button disabled={busy === r.id} onClick={() => act(r.id, "PREPARING")} className="inline-flex items-center gap-1 rounded-lg bg-ink-900 px-2 py-1 text-[11px] font-bold text-white hover:bg-ink-800 disabled:opacity-50">
              <Play className="h-3 w-3" /> Start cook
            </button>
          )}
          {r.status === "Cooking" && (
            <button disabled={busy === r.id} onClick={() => act(r.id, "READY")} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-green-700 disabled:opacity-50">
              <Check className="h-3 w-3" /> Mark ready
            </button>
          )}
          {r.status === "Ready" && <span className="text-[11px] font-semibold text-green-700">Ready for handoff</span>}
        </div>
      ),
    },
  ];

  const navItems: { id: KitchenSection; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <ChefHat className="h-4 w-4" /> },
    { id: "kitchen", label: "Orders / Queue", icon: <ClipboardList className="h-4 w-4" /> },
    { id: "recipes", label: "Recipe / SOP", icon: <BookOpen className="h-4 w-4" /> },
    { id: "inventory", label: "Ingredient stock", icon: <Package className="h-4 w-4" /> },
    { id: "low-stock", label: "Low stock", icon: <AlertTriangle className="h-4 w-4" /> },
    { id: "wastage", label: "Wastage", icon: <Trash2 className="h-4 w-4" /> },
    { id: "expenses", label: "Kitchen expenses", icon: <Wallet className="h-4 w-4" /> },
    { id: "quality", label: "Food quality", icon: <Star className="h-4 w-4" /> },
    { id: "staff", label: "Kitchen staff", icon: <Users className="h-4 w-4" /> },
    { id: "report", label: "Kitchen report", icon: <BarChart3 className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {section !== "overview" && (
            <button onClick={() => setSection("overview")} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50">
              <ArrowLeft className="h-3.5 w-3.5" /> Overview
            </button>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Head cook workspace</p>
            <h2 className="font-display text-lg font-bold text-ink-900">{SECTION_LABEL[section]}</h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotifyOwnerButton rid={rid} />
          <button onClick={refresh} disabled={refreshing} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50 disabled:opacity-50">
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} /> Refresh
          </button>
          <Button size="sm" variant="outline" href={`/kitchen?restaurantId=${rid}`} target="_blank">Open kitchen TV</Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {navItems.map((n) => (
          <button key={n.id} onClick={() => setSection(n.id)}
            className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition",
              section === n.id ? "bg-ink-900 text-white" : "border border-ink-200 bg-white text-ink-600 hover:bg-ink-50 hover:text-ink-900")}>
            {n.icon} {n.label}
          </button>
        ))}
      </div>

      {section === "overview" && (
        <div className="space-y-6">
          <section>
            <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-ink-500">Kitchen overview</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {stats.map((st) => (
                <button key={st.label} onClick={() => setSection("kitchen")} className="rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-card transition hover:border-brand-300">
                  <p className="text-[11px] uppercase tracking-wide text-ink-400">{st.label}</p>
                  <p className="mt-1 text-2xl font-bold text-ink-900">{st.value}</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-ink-500">Kitchen modules</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {MODULES.filter((m, i, arr) => arr.findIndex(x => x.id === m.id && x.label === m.label) === i).map((m) => (
                <button key={m.label} onClick={() => setSection(m.id)}
                  className="rounded-2xl border border-ink-100 bg-white px-4 py-3 text-left shadow-card transition hover:border-brand-300 hover:bg-brand-50">
                  <span className="text-xl">{m.emoji}</span>
                  <p className="mt-1 text-xs font-semibold text-ink-800">{m.label}</p>
                  <p className="mt-0.5 text-[10px] text-ink-400">{m.desc}</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Today's checklist</CardTitle>
                  <CardDescription>Auto-generated from live kitchen data — tick items off as you finish them.</CardDescription>
                </div>
                <button onClick={() => setSection("report")} className="text-xs font-bold text-brand-700 hover:underline">Share report</button>
              </CardHeader>
              <CardContent>
                <KitchenChecklist tasks={local?.tasks ?? []} />
              </CardContent>
            </Card>
          </section>

          <section>
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle>Production queue</CardTitle>
                  <CardDescription>Live kitchen line — preparing, cooking and ready tickets</CardDescription>
                </div>
                <button onClick={() => setSection("kitchen")} className="text-xs font-bold text-brand-700 hover:underline">Open full board</button>
              </CardHeader>
              <CardContent>
                {k.queue?.length ? <DataTable columns={queueColumns} rows={k.queue} /> : <p className="py-6 text-center text-sm text-ink-400">No tickets in the queue right now.</p>}
              </CardContent>
            </Card>
          </section>
        </div>
      )}

      {section === "kitchen" && <KitchenDisplay rid={rid} />}
      {section === "recipes" && <RecipesSection rid={rid} />}
      {section === "inventory" && <Inventory rid={rid} />}
      {section === "low-stock" && <LowStockView rid={rid} />}
      {section === "wastage" && <WastageSection rid={rid} />}
      {section === "expenses" && <ExpensesSection rid={rid} />}
      {section === "quality" && <Reviews rid={rid} />}
      {section === "staff" && <StaffHubSection rid={rid} />}
      {section === "report" && <KitchenReportView rid={rid} data={local} />}
    </div>
  );
}

function LowStockView({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<{ ingredients: any[] } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [requesting, setRequesting] = React.useState(false);
  const load = React.useCallback(() => {
    setLoading(true);
    return apiFetch<{ ingredients: any[] }>(`restaurant/inventory?restaurantId=${rid}`)
      .then((d) => setData(d))
      .catch(() => setData({ ingredients: [] }))
      .finally(() => setLoading(false));
  }, [rid]);
  React.useEffect(() => { void load(); }, [load]);
  const low = (data?.ingredients ?? []).filter((i) => i.stock < i.lowStockThreshold);

  const requestRestock = async () => {
    if (!low.length) return;
    setRequesting(true);
    try {
      const summary = `Kitchen needs restock: ${low
        .map((i) => `${i.name} (${i.stock} ${i.unit} left, reorder at ${i.lowStockThreshold})`)
        .join("; ")}.`.slice(0, 480);
      const d = await apiFetch<{ recipients: number }>("restaurant/kitchen/share-report", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, audience: "all", title: "Restock request from kitchen", summary }),
      });
      push(`Restock request sent — ${d.recipients} teammate(s) notified.`);
    } catch {
      push("Could not send the restock request.", "error");
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-red-500" /> Low stock items</CardTitle>
            <CardDescription>Ingredients below their reorder level — restock these first.</CardDescription>
          </div>
          <button
            onClick={requestRestock}
            disabled={requesting || low.length === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink-900 px-3 py-2 text-xs font-bold text-white hover:bg-ink-800 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" /> {requesting ? "Sending…" : "Request restock"}
          </button>
        </CardHeader>
        <CardContent>
          {loading ? <Skeleton className="h-24 w-full" /> : low.length === 0 ? (
            <p className="rounded-xl bg-green-50 px-4 py-6 text-center text-sm font-semibold text-green-700">All ingredients are above reorder level.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-ink-100 text-left text-xs text-ink-400">
                  <th className="pb-2 pr-3 font-semibold">Ingredient</th>
                  <th className="pb-2 pr-3 font-semibold">In stock</th>
                  <th className="pb-2 pr-3 font-semibold">Reorder at</th>
                  <th className="pb-2 font-semibold">Status</th>
                </tr></thead>
                <tbody>
                  {low.map((i) => (
                    <tr key={i.id} className="border-b border-ink-50">
                      <td className="py-2 pr-3 font-semibold text-ink-900">{i.name}</td>
                      <td className="py-2 pr-3 text-red-600 font-bold">{i.stock} {i.unit}</td>
                      <td className="py-2 pr-3 text-ink-500">{i.lowStockThreshold} {i.unit}</td>
                      <td className="py-2"><Badge tone="danger">Low stock</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      <Inventory rid={rid} />
    </div>
  );
}


function NotifyOwnerButton({ rid }: { rid: string }) {
  const { push } = useToast();
  const [busy, setBusy] = React.useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const d = await apiFetch<{ recipients: number }>("restaurant/kitchen/share-report", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, title: "Head cook needs your attention", summary: "Please check the kitchen — a head cook alert was raised from the kitchen workspace." }),
      });
      push(`Owner alerted — ${d.recipients} teammate(s) notified.`);
    } catch {
      push("Could not alert the owner.", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button onClick={send} disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50">
      <BellRing className="h-3.5 w-3.5" /> {busy ? "Alerting…" : "Alert owner"}
    </button>
  );
}

function KitchenReportView({ rid, data }: { rid: string; data: any }) {
  const { push } = useToast();
  const o = data?.kitchen?.overview ?? {};
  const staff = data?.overview ?? {};
  const lowStock = Number(staff.lowStock ?? 0);
  const delayed = Number(o.issues ?? 0);
  const completed = Number(o.completed ?? 0);
  const todayOrders = Number(o.todayOrders ?? 0);
  const [summary, setSummary] = React.useState("");
  const [audience, setAudience] = React.useState<"all" | "owner">("all");
  const [shareOpen, setShareOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [history, setHistory] = React.useState<{ at: string; to: string; summary: string; recipients: number; names: string[] }[]>([]);

  React.useEffect(() => {
    setSummary(`Kitchen update: ${completed}/${todayOrders} orders completed today. ${delayed} delayed ticket(s), ${lowStock} low-stock ingredient(s). ${staff.staffPresent ?? 0}/${staff.staffTotal ?? 0} staff present.`);
  }, [completed, todayOrders, delayed, lowStock, staff.staffPresent, staff.staffTotal]);

  const report = () => ({
    title: "Kitchen report",
    subtitle: `${data?.restaurant?.name ?? "Restaurant"} · ${data?.today ?? new Date().toISOString().slice(0, 10)}`,
    meta: [
      ["Prepared by", data?.staff?.name ?? "Head Cook"],
      ["Role", data?.roleDef?.title ?? data?.staff?.position ?? "Kitchen"],
      ["Orders today", String(todayOrders)],
      ["Completed", String(completed)],
      ["Delayed tickets", String(delayed)],
      ["Low-stock items", String(lowStock)],
    ] as [string, string][],
    sections: [
      {
        title: "Kitchen snapshot",
        columns: [{ label: "Metric", w: 200 }, { label: "Value", w: 120 }],
        rows: [
          ["Preparing", String(o.preparing ?? 0)],
          ["Cooking", String(o.cooking ?? 0)],
          ["Ready", String(o.ready ?? 0)],
          ["Completed", String(completed)],
          ["Delayed / issues", String(delayed)],
          ["Low-stock ingredients", String(lowStock)],
        ] as (string | number)[][],
      },
    ],
    foot: summary,
  });

  const download = () => {
    const blob = buildReportPdf(report());
    downloadPdf(blob, `Kitchen_Report_${rid}_${new Date().toISOString().slice(0, 10)}.pdf`);
    push("Kitchen report PDF downloaded.");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      push("Report summary copied.");
    } catch {
      push("Could not copy summary.", "error");
    }
  };

  const share = async () => {
    setBusy(true);
    try {
      const d = await apiFetch<{ recipients: number; recipientList?: { id: string; name: string; role: string }[] }>("restaurant/kitchen/share-report", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, audience, title: audience === "owner" ? "Kitchen report for owner" : "Kitchen report shared with team", summary }),
      });
      const names = (d.recipientList ?? []).map((r) => r.name);
      setHistory((h) => [{
        at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
        to: audience === "owner" ? "Owner" : "Owner & on-duty staff",
        summary,
        recipients: d.recipients,
        names,
      }, ...h].slice(0, 6));
      push(`Report shared — ${d.recipients} teammate(s) notified${names.length ? `: ${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}` : ""}.`);
      setShareOpen(false);
    } catch {
      push("Could not share the report.", "error");
    } finally {
      setBusy(false);
    }
  };

  const cards = [
    { label: "Orders today", value: String(todayOrders) },
    { label: "Completed", value: String(completed) },
    { label: "Delayed tickets", value: String(delayed), warn: delayed > 0 },
    { label: "Low stock", value: String(lowStock), warn: lowStock > 0 },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={cn("rounded-2xl border bg-white p-4 shadow-card", c.warn ? "border-red-200" : "border-ink-100")}>
            <p className="text-[11px] uppercase tracking-wide text-ink-400">{c.label}</p>
            <p className={cn("mt-1 text-2xl font-bold", c.warn ? "text-red-600" : "text-ink-900")}>{c.value}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5 text-brand-600" /> Kitchen report</CardTitle>
          <CardDescription>Share the daily kitchen summary with the owner and your team.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className="w-full rounded-xl border border-ink-200 p-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setShareOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
              <Share2 className="h-4 w-4" /> Share report
            </button>
            <button onClick={download} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-bold text-ink-700 hover:bg-ink-50">
              <Download className="h-4 w-4" /> Download PDF
            </button>
            <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-bold text-ink-700 hover:bg-ink-50">
              <Copy className="h-4 w-4" /> Copy summary
            </button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><StickyNote className="h-5 w-5 text-brand-600" /> Shift handover</CardTitle>
          <CardDescription>Leave a note for the next shift — send it to the team with one tap.</CardDescription>
        </CardHeader>
        <CardContent>
          <ShiftHandover rid={rid} />
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recently shared</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {history.map((h, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2 text-xs">
                <span className="font-semibold text-ink-800">{h.to}</span>
                <span className="text-ink-500">{h.names.length ? h.names.join(", ") : `${h.recipients} notified`}</span>
                <span className="text-ink-400">{h.at}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={<span className="flex items-center gap-2"><Share2 className="h-5 w-5 text-brand-600" /> Share kitchen report</span>}
        size="sm"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button onClick={() => setShareOpen(false)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
            <button onClick={share} disabled={busy} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
              {busy ? "Sharing…" : "Share now"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Send to</p>
            <label className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2.5 text-sm font-semibold text-ink-800">
              <input type="radio" checked={audience === "all"} onChange={() => setAudience("all")} /> Owner & on-duty staff
            </label>
            <label className="mt-2 flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-2.5 text-sm font-semibold text-ink-800">
              <input type="radio" checked={audience === "owner"} onChange={() => setAudience("owner")} /> Owner only
            </label>
          </div>
          <div className="rounded-xl bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
            <p className="font-semibold text-ink-800">Preview</p>
            <p className="mt-1">{summary}</p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ShiftHandover({ rid }: { rid: string }) {
  const { push } = useToast();
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const send = async () => {
    if (!note.trim()) return push("Write a handover note first.", "error");
    setBusy(true);
    try {
      const d = await apiFetch<{ recipients: number }>("restaurant/kitchen/share-report", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, title: "Shift handover note", summary: note.trim() }),
      });
      push(`Handover note sent — ${d.recipients} teammate(s) notified.`);
      setNote("");
    } catch {
      push("Could not send the handover note.", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2">
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="e.g. Prep 6 portions of dal for tonight, reserve paneer for table 4..." className="w-full rounded-xl border border-ink-200 p-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
      <button onClick={send} disabled={busy} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
        <Send className="h-4 w-4" /> {busy ? "Sending…" : "Send to team"}
      </button>
    </div>
  );
}

function KitchenChecklist({ tasks }: { tasks: any[] }) {
  const [done, setDone] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    const initial: Record<string, boolean> = {};
    for (const t of tasks) initial[t.id] = t.status === "Completed";
    setDone(initial);
  }, [tasks]);

  if (!tasks.length) {
    return <p className="py-6 text-center text-sm text-ink-400">No checklist items for today.</p>;
  }

  const completed = tasks.filter((t) => done[t.id]).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-ink-500">
        <span>{completed}/{tasks.length} done</span>
        <span className={cn(completed === tasks.length ? "text-green-700" : "text-amber-700")}>
          {completed === tasks.length ? "All clear" : `${tasks.length - completed} remaining`}
        </span>
      </div>
      {tasks.map((t) => (
        <label
          key={t.id}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition",
            done[t.id] ? "border-green-200 bg-green-50" : "border-ink-100 bg-white hover:bg-ink-50",
          )}
        >
          <input
            type="checkbox"
            checked={!!done[t.id]}
            onChange={(e) => setDone((d) => ({ ...d, [t.id]: e.target.checked }))}
            className="mt-0.5 h-4 w-4"
          />
          <span className="flex-1">
            <span className={cn("block text-sm font-semibold", done[t.id] ? "text-green-800 line-through" : "text-ink-900")}>{t.label}</span>
            <span className="mt-0.5 block text-xs text-ink-500">{t.note}</span>
          </span>
          <Badge tone={t.priority === "High" ? "danger" : t.priority === "Medium" ? "warning" : "neutral"}>{t.priority}</Badge>
        </label>
      ))}
    </div>
  );
}

export function KitchenSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}
