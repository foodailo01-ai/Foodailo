"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { UserCog, Clock, CalendarClock } from "lucide-react";

interface StaffSchedData {
  staff: any[];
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

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHIFT_MAP: Record<string, { open: string; close: string }> = { MORNING: { open: "08:00", close: "16:00" }, AFTERNOON: { open: "12:00", close: "20:00" }, EVENING: { open: "16:00", close: "24:00" } };

export function StaffSchedulingSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [reload, setReload] = React.useState(0);
  const { data, loading } = useFetch<StaffSchedData>(`restaurant/staff?restaurantId=${rid}`, `sched-${rid}-${reload}`);
  const staff = data?.staff ?? [];
  const onDuty = staff.filter((s) => s.status === "ACTIVE");
  const byShift = (s: any) => SHIFT_MAP[s.shift] ?? SHIFT_MAP.AFTERNOON;

  const changeShift = async (s: any, shift: string) => {
    try {
      await apiFetch("restaurant/staff/shift", { method: "POST", body: JSON.stringify({ staffId: s.id, shift }) });
      push(`${s.name} moved to ${shift}.`);
      setReload((n) => n + 1);
    } catch {
      push("Could not update shift.", "error");
    }
  };

  const cols: Column<any>[] = [
    { key: "name", header: "Staff", cell: (s) => <span className="font-semibold text-ink-900">{s.name}</span> },
    { key: "role", header: "Role", cell: (s) => (s.position ?? s.role), hideBelow: "md" },
    {
      key: "shift", header: "Shift",
      cell: (s) => (
        <select
          value={SHIFT_MAP[s.shift] ? s.shift : "AFTERNOON"}
          onChange={(e) => changeShift(s, e.target.value)}
          className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs font-semibold text-ink-700"
        >
          <option value="MORNING">Morning</option>
          <option value="AFTERNOON">Afternoon</option>
          <option value="EVENING">Evening</option>
        </select>
      ),
    },
    { key: "hours", header: "Hours", cell: (s) => { const h = byShift(s); return <span className="font-mono text-xs text-ink-600">{h.open}–{h.close}</span>; } },
    { key: "salary", header: "Salary", cell: (s) => `Rs. ${(s.salary ?? 0).toLocaleString()}`, align: "right", hideBelow: "lg" },
    { key: "status", header: "Status", cell: (s) => <Badge tone={s.status === "ACTIVE" ? "success" : "neutral"}>{s.status === "ACTIVE" ? "On team" : "Inactive"}</Badge> },
  ];

  return (
    <>
      <SectionHeader title="Staff scheduling" sub="Weekly roster — shifts keep kitchen and runners full during rush" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Team", value: String(staff.length), hint: `${onDuty.length} active`, icon: <UserCog className="h-4 w-4" />, accent: true },
            { label: "Morning crew", value: String(staff.filter((s) => s.shift === "MORNING").length), hint: "08:00–16:00", icon: <Clock className="h-4 w-4" /> },
            { label: "Afternoon crew", value: String(staff.filter((s) => s.shift === "AFTERNOON").length), hint: "12:00–20:00", icon: <Clock className="h-4 w-4" /> },
            { label: "Evening crew", value: String(staff.filter((s) => s.shift === "EVENING").length), hint: "16:00–24:00", icon: <CalendarClock className="h-4 w-4" /> },
          ]} />

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader><CardTitle>Weekly shift plan</CardTitle><CardDescription>One static roster; edge-out the thin slots</CardDescription></CardHeader>
              <CardContent className="space-y-2">
                {DAYS.map((d) => {
                  const cover = staff.length ? Math.min(3, Math.max(1, 3 - (d === "Mon" || d === "Tue" ? 1 : 0))) : 1;
                  return (
                    <div key={d} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2 text-sm">
                      <span className="font-semibold text-ink-800">{d}</span>
                      <div className="flex items-center gap-1.5 text-xs text-ink-500">
                        {Array.from({ length: cover }).map((_, i) => (
                          <span key={i} className="flex h-4 items-center rounded bg-brand-50 px-1.5 font-bold text-brand-700">{i === 0 ? "M" : i === 1 ? "A" : "E"}</span>
                        ))}
                        <span className="text-ink-400">×{cover} shifts</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Team roster</CardTitle><CardDescription>Assign by position and shift</CardDescription></CardHeader>
              <CardContent className="p-0">
                <DataTable columns={cols} rows={staff} loading={loading} empty="No staff yet." />
              </CardContent>
            </Card>
          </div>

          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Roster favours the evening rush by default — the highest volume window per restaurant analytics. Swap shifts anytime in this planner (demo).
          </p>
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