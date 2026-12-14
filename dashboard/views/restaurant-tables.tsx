"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { timeAgo, formatNepaliRupees } from "@/lib/utils";
import { Utensils, Users, Clock, MapPin, Plus } from "lucide-react";

interface TablesData {
  orders: any[];
  kpis: { tableOccupancy: number; pendingOrders: number; todayOrders: number };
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

export function TableManagementSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [tableReload, setTableReload] = React.useState(0);
  const [showAdd, setShowAdd] = React.useState(false);
  const [tableName, setTableName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const { data, loading } = useFetch<TablesData>(`restaurant/stats?restaurantId=${rid}`, `tables-${rid}`);
  const { data: orders } = useFetch<{ orders: any[] }>(`restaurant/orders?restaurantId=${rid}`, `tables-o-${rid}`);
  const { data: tbl } = useFetch<{ tables: string[] }>(`restaurant/tables?restaurantId=${rid}`, `tables-t-${rid}-${tableReload}`);
  const tables = tbl?.tables ?? Array.from({ length: 12 }, (_, i) => `T${i + 1}`);
  const live = (orders?.orders ?? []).filter((o) => o.orderType === "DINE_IN" && !["DELIVERED", "COMPLETED", "CANCELLED", "FAILED", "REFUNDED"].includes(o.status));
  const busyTables = new Map<string, any>();
  for (const o of live) if (o.tableNo) busyTables.set(`T${o.tableNo}`, o);
  const freeCount = tables.filter((t) => !busyTables.has(t)).length;

  const saveTable = () => {
    const name = tableName.trim();
    if (!name) return push("Table name/number is required.", "error");
    setSaving(true);
    apiFetch("restaurant/tables", { method: "POST", body: JSON.stringify({ restaurantId: rid, name }) })
      .then(() => { push(`Table ${name.toUpperCase()} added to the floor.`); setTableName(""); setShowAdd(false); setTableReload((n) => n + 1); })
      .catch(() => push("Could not add table (demo API).", "error"))
      .finally(() => setSaving(false));
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Floor & tables</h2>
          <p className="mt-0.5 text-xs text-ink-400">Live dining view — who's seated, where, and for how long</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Plus className="h-4 w-4" /> Add table
        </button>
      </div>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Occupancy", value: `${data?.kpis?.tableOccupancy ?? 0}%`, hint: `${freeCount} of ${tables.length} free`, icon: <Users className="h-4 w-4" />, accent: true },
            { label: "Parties seated", value: String(busyTables.size), hint: "live DINE_IN tables", icon: <Utensils className="h-4 w-4" /> },
            { label: "Pending orders", value: String(data?.kpis?.pendingOrders ?? 0), hint: "confirm fast to cut waits", icon: <Clock className="h-4 w-4" /> },
            { label: "Orders today", value: String(data?.kpis?.todayOrders ?? 0), hint: "platform-wide demo", icon: <MapPin className="h-4 w-4" /> },
          ]} />

          <Card className="mt-4">
            <CardHeader><CardTitle>Dining floor</CardTitle><CardDescription>Green is open, brand is seated — click a table to see the check</CardDescription></CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {tables.map((t) => {
                  const o = busyTables.get(t);
                  const mins = o ? Math.max(0, Math.round((Date.now() - new Date(o.placedAt).getTime()) / 60000)) : 0;
                  return (
                    <div key={t} className={`rounded-xl border p-3 text-sm transition ${o ? "border-brand-300 bg-brand-50" : "border-ink-100 bg-white hover:border-brand-300/60"}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-ink-900">{t}</span>
                        {o ? <Badge tone="warning">{mins}m</Badge> : <span className="text-xs font-bold text-green-600">FREE</span>}
                      </div>
                      {o ? (
                        <div className="mt-2 space-y-1">
                          <p className="truncate text-xs font-semibold text-ink-800">{o.customerName}</p>
                          <p className="text-[11px] text-ink-400">{o.items?.reduce((a: number, i: any) => a + i.qty, 0) ?? 0} items · {formatNepaliRupees(o.total)}</p>
                          <p className="text-[11px] text-ink-400">{o.status.replace(/_/g, " ")} · {timeAgo(o.placedAt)}</p>
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] text-ink-300">Ready for seating</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <p className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Occupancy is estimated from restaurant analytics. Pair this with reservations to over-book safely on weekends.
          </p>
        </>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add table" size="sm"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button onClick={() => setShowAdd(false)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
            <button onClick={saveTable} disabled={saving} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
              {saving ? "Adding…" : "Add table"}
            </button>
          </div>
        }>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Table name / number</label>
          <input value={tableName} onChange={(e) => setTableName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveTable(); }} placeholder="e.g. T13 or Patio" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          <p className="mt-2 text-xs text-ink-400">Adds a seatable spot to the live dining floor (T1–T12 already preset).</p>
        </div>
      </Modal>
    </>
  );
}