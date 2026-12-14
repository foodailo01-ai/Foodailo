"use client";

import * as React from "react";
import QRCode from "qrcode";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { DataTable } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { Input, Field, Switch } from "@/components/ui/forms";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import { buildReportPdf, downloadPdf } from "@/lib/pdf";
import {
  Users, UserPlus, CalendarCheck2, ClipboardList, Gauge, KeyRound, ArrowLeft, Pencil, Upload, CheckCircle2, XCircle, FileDown, FileText, Plus, TrendingUp, TrendingDown, Clock, RefreshCw, QrCode, Download, Printer, ExternalLink, Link2, Store, ShieldCheck, Save, RotateCcw,
} from "lucide-react";

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark";

const STATUS_TONE: Record<string, Tone> = {
  PRESENT: "success", LATE: "warning", LATE_REVIEW: "danger", ABSENT: "danger", LEAVE: "info", HALF_DAY: "neutral", HOLIDAY: "neutral", OVERTIME: "brand",
  ACTIVE: "success", INACTIVE: "neutral", INVITED: "warning",
  PENDING: "warning", APPROVED: "success", REJECTED: "danger",
  ANNUAL: "brand", SICK: "danger", EMERGENCY: "warning", PLANNED: "info", UNPAID: "neutral",
};

const LEVEL_ORDER = ["none", "view", "assigned", "manage", "full"] as const;
const LEVEL_LABEL: Record<string, string> = { none: "—", view: "V", assigned: "A", manage: "M", full: "F" };

const ATT_STATUSES = ["PRESENT", "LATE", "LATE_REVIEW", "ABSENT", "LEAVE", "HALF_DAY", "OVERTIME"] as const;

interface LeaveReq {
  id: string; staffId: string; type: string; startDate: string; endDate: string; days: number;
  reason: string; kind: "PLANNED" | "EMERGENCY"; status: "PENDING" | "APPROVED" | "REJECTED";
  appliedAt: string; decidedBy?: string; decidedAt?: string;
}
interface ActivityRow { id: string; staffId: string; at: string; text: string; }
interface InviteRow { id: string; staffId: string; token: string; channels: string[]; status: "PENDING" | "ACCEPTED" | "EXPIRED"; sentAt: string; acceptedAt?: string; acceptedBy?: string; expiresAt: string; }
interface PerfRow { score: number; trend: number; trendDir: "up" | "down"; attendanceRate: number; hasPhoto: boolean; kpis: { label: string; value: string; target: string; tone: Tone }[]; roleTitle: string; }

interface StaffHubData {
  staff: any[];
  roles: { id: string; title: string; department: string; responsibilities: string; description: string; perms: { module: string; level: string }[] }[];
  modules: string[];
  permissionMap: Record<string, { module: string; level: string; source: "role" | "custom" }[]>;
  attendance: { id: string; staffId: string; date: string; status: string; checkedIn?: string; checkedOut?: string; hours?: number; note?: string; approvedBy?: string; clockedInAt?: string; clockedOutAt?: string; source?: string; needsReview?: boolean; lateMinutes?: number }[];
  leaveRequests: LeaveReq[];
  leaveBalances: { staffId: string; annual: number; used: number; remaining: number }[];
  activity: ActivityRow[];
  invites: InviteRow[];
  performance: PerfRow[];
  policy: { dutyStart: string; graceMinutes: number; reviewWindowMinutes: number; absentAfterMinutes: number; autoMarkAbsent: boolean; blockAfterAbsent: boolean };
  missing: { id: string; name: string; position: string; phone: string }[];
  summary: { total: number; present: number; late: number; lateReview: number; absent: number; onLeave: number; missing: number; leavePending: number; attendancePct: number };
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

const todayKey = () => new Date().toISOString().slice(0, 10);
const empCode = (i: number) => `EMP-${String(i + 1).padStart(3, "0")}`;

export function StaffHubSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [reload, setReload] = React.useState(0);
  const [tab, setTab] = React.useState<"people" | "attendance" | "policy" | "leave" | "performance" | "permissions" | "attend-qr">("people");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [showAdd, setShowAdd] = React.useState(false);
  const [showLeave, setShowLeave] = React.useState(false);
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const { data, loading } = useFetch<StaffHubData>(`restaurant/staffhub?restaurantId=${rid}`, `hub-${rid}-${reload}`);
  const staff = data?.staff ?? [];
  const roles = data?.roles ?? [];
  const refresh = () => setReload((n) => n + 1);
  const roleTitle = (id?: string) => roles.find((r) => r.id === id)?.title;
  const roleDept = (id?: string) => roles.find((r) => r.id === id)?.department;
  const staffById = (id: string) => staff.find((s) => s.id === id);
  const balanceOf = (id: string) => data?.leaveBalances.find((b) => b.staffId === id);
  const sel = selected ? staffById(selected) : null;

  const downloadPayroll = () => {
    const rows = staff.map((s) => [s.name, s.position ?? s.role ?? "-", s.phone ?? "-", String(s.shift ?? "-"), `Rs. ${(s.salary ?? 0).toLocaleString("en-IN")}`, s.status === "ACTIVE" ? "Active" : "Inactive"]);
    const active = staff.filter((s) => s.status === "ACTIVE");
    const total = active.reduce((a, s) => a + (s.salary ?? 0), 0);
    const blob = buildReportPdf({
      title: "Staff & payroll report",
      subtitle: "Monthly salary register",
      meta: [["Branch", rid], ["Team size", String(staff.length)], ["Active staff", String(active.length)], ["Active payroll", `Rs. ${total.toLocaleString("en-IN")}`], ["Generated", new Date().toLocaleDateString("en-GB")]],
      sections: [{
        title: "Salary register",
        columns: [{ label: "Staff", w: 2.3 }, { label: "Role", w: 1.7 }, { label: "Phone", w: 1.9 }, { label: "Shift", w: 1.1 }, { label: "Salary", w: 1.2 }, { label: "Status", w: 0.9 }],
        rows,
        totals: ["Payroll total", "", "", "", `Rs. ${total.toLocaleString("en-IN")}`, ""],
      }],
      foot: "Generated from Foodailo Restaurant OS",
    });
    downloadPdf(blob, `Payroll_${rid}_${todayKey()}.pdf`);
    push("Payroll PDF downloaded.");
  };

  const markAttendance = async (staffId: string, status: string, date?: string) => {
    setSavingId(staffId);
    try {
      await apiFetch("restaurant/staff/attendance", { method: "POST", body: JSON.stringify({ staffId, date, status }) });
      push(`${staffById(staffId)?.name ?? "Staff"} marked ${status.replace("_", " ").toLowerCase()}.`);
      refresh();
    } catch {
      push("Could not mark attendance.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const sweepMissing = async () => {
    setSavingId("__sweep");
    try {
      const r = await apiFetch<{ count: number }>("restaurant/staff/attendance/sweep", { method: "POST", body: JSON.stringify({ restaurantId: rid }) });
      push(r.count > 0 ? `${r.count} missing staff member(s) marked absent per your policy.` : "Nothing missing — everyone checked in.");
      refresh();
    } catch {
      push("Could not run the missing-attendance sweep.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const decideLeave = async (req: LeaveReq, approve: boolean) => {
    setSavingId(req.id);
    try {
      await apiFetch("restaurant/staff/leave/decide", { method: "POST", body: JSON.stringify({ requestId: req.id, approve }) });
      push(`${staffById(req.staffId)?.name ?? "Staff"} leave ${approve ? "approved" : "rejected"}.`);
      refresh();
    } catch {
      push("Could not decide leave request.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const uploadPhoto = async (staffId: string, file: File) => {
    setSavingId(`photo-${staffId}`);
    try {
      const fd = new FormData();
      fd.append("staffId", staffId);
      fd.append("file", file);
      await apiFetch("restaurant/staff/photo", { method: "POST", body: fd });
      push("Profile photo updated.");
      refresh();
    } catch {
      push("Could not upload photo.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const uploadDoc = async (staffId: string, type: string, file: File) => {
    const t = savingId;
    setSavingId(`doc-${staffId}-${type}`);
    try {
      const fd = new FormData();
      fd.append("staffId", staffId);
      fd.append("type", type);
      fd.append("file", file);
      await apiFetch("restaurant/staff/document", { method: "POST", body: fd });
      push(type === "CONTRACT" ? "Employment contract uploaded." : type === "GOV_ID" ? "Government ID proof uploaded." : "Document uploaded.");
      refresh();
    } catch {
      push("Could not upload document.", "error");
    } finally {
      setSavingId(t);
    }
  };

  const updateStaff = async (staffId: string, patch: Record<string, unknown>) => {
    try {
      await apiFetch("restaurant/staff/update", { method: "POST", body: JSON.stringify({ staffId, ...patch }) });
      push("Profile updated.");
      refresh();
      return true;
    } catch {
      push("Could not update profile.", "error");
      return false;
    }
  };

  const saveRolePerm = async (roleId: string, module: string, level: string) => {
    const role = roles.find((r) => r.id === roleId);
    const perms = (role?.perms ?? []).map((p) => ({ module: p.module, level: p.level }));
    const existing = perms.find((p) => p.module === module);
    if (existing) existing.level = level;
    else perms.push({ module, level });
    setSavingId(`rp-${roleId}-${module}`);
    try {
      await apiFetch("restaurant/staff/roles/update", { method: "POST", body: JSON.stringify({ restaurantId: rid, roleId, perms }) });
      push(`Role “${role?.title ?? roleId}” updated — ${module} set to ${level}.`);
      refresh();
    } catch {
      push("Could not update role permissions.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const TABS = [
    { id: "people" as const, label: "People", icon: <Users className="h-4 w-4" /> },
    { id: "attend-qr" as const, label: "QR Attendance", icon: <QrCode className="h-4 w-4" /> },
    { id: "attendance" as const, label: "Attendance", icon: <CalendarCheck2 className="h-4 w-4" /> },
    { id: "policy" as const, label: "Attendance Policy", icon: <ShieldCheck className="h-4 w-4" /> },
    { id: "leave" as const, label: "Leave", icon: <ClipboardList className="h-4 w-4" /> },
    { id: "performance" as const, label: "Performance", icon: <Gauge className="h-4 w-4" /> },
    { id: "permissions" as const, label: "Permissions", icon: <KeyRound className="h-4 w-4" /> },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Staff hub</h2>
          <p className="mt-0.5 text-xs text-ink-400">Profiles, attendance, leave & performance for this branch</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={downloadPayroll} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 py-2 text-sm font-bold text-ink-600 hover:bg-ink-50">
            <FileDown className="h-4 w-4" /> Payroll PDF
          </button>
          <button onClick={() => setShowAdd(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
            <UserPlus className="h-4 w-4" /> Add staff
          </button>
        </div>
      </div>

      <div className="mb-4 flex gap-1 rounded-xl bg-ink-50 p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition ${tab === t.id ? "bg-white text-ink-900 shadow-sm" : "text-ink-400 hover:text-ink-700"}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {loading ? <Skeleton className="h-64 w-full" /> : (
        <>
          {tab === "attend-qr" && (
            <AttendanceQrPanel rid={rid} staff={staff} attendance={data?.attendance ?? []} />
          )}

          {tab === "people" && (
            <>
              <KpiRow stats={[
                { label: "Total staff", value: String(data?.summary.total ?? 0), hint: `${data?.summary.attendancePct ?? 0}% today`, icon: <Users className="h-4 w-4" />, accent: true },
                { label: "Present now", value: String(data?.summary.present ?? 0), hint: `${data?.summary.late ?? 0} late`, icon: <CalendarCheck2 className="h-4 w-4" /> },
                { label: "Absent", value: String(data?.summary.absent ?? 0), hint: "today", icon: <XCircle className="h-4 w-4" /> },
                { label: "On leave", value: String(data?.summary.onLeave ?? 0), hint: `${data?.summary.leavePending ?? 0} requests pending`, icon: <ClipboardList className="h-4 w-4" /> },
              ]} />

              <Card className="mt-4">
                <CardHeader><CardTitle>Team roster</CardTitle><CardDescription>Tap View for the full profile of any staff member</CardDescription></CardHeader>
                <CardContent className="p-0">
                  <DataTable
                    columns={[
                      { key: "name", header: "Staff", cell: (s: any) => <span className="font-semibold text-ink-900">{s.name}</span> },
                      { key: "role", header: "Role", cell: (s: any) => <span>{roleTitle(s.roleId) ?? s.position ?? s.role}</span> },
                      { key: "dept", header: "Department", cell: (s: any) => s.department ?? roleDept(s.roleId) ?? <span className="text-ink-300">—</span>, hideBelow: "lg" },
                      { key: "shift", header: "Shift", cell: (s: any) => <Badge tone="neutral">{s.shift}</Badge> },
                      { key: "att", header: "Att. %", cell: (s: any) => <span className="text-xs font-bold">{data?.performance.find((p: any) => s)?.attendanceRate ?? 100}%</span>, hideBelow: "md" },
                      { key: "status", header: "Status", cell: (s: any) => <Badge tone={STATUS_TONE[s.status] ?? "neutral"}>{s.status}</Badge> },
                      { key: "actions", header: "", align: "right", cell: (s: any) => (
                        <button onClick={() => setSelected(s.id)} className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs font-bold text-ink-600 hover:bg-ink-50">View</button>
                      ) },
                    ]}
                    rows={staff}
                    loading={loading}
                    empty="No staff yet — add your first teammate."
                  />
                </CardContent>
              </Card>
            </>
          )}

          {tab === "attendance" && (
            <>
              <p className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                Policy: duty starts <b>{data?.policy.dutyStart ?? "07:00"}</b> · within <b>{data?.policy.graceMinutes ?? 30}m</b> late → <b>Late</b> · up to <b>{(data?.policy.graceMinutes ?? 30) + (data?.policy.reviewWindowMinutes ?? 30)}m</b> → <b>Late / manager review</b> · later than <b>{data?.policy.absentAfterMinutes ?? 60}m</b> → <b>Leave/Absent</b>. No check-in → <b>Absent</b> (auto-mark when enabled).
              </p>
              {(data?.missing?.length ?? 0) > 0 && (
                <Card className="mb-4">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <CardTitle>Missing attendance</CardTitle>
                        <CardDescription>{data?.missing.length} active team member(s) with no check-in past the policy cutoff</CardDescription>
                      </div>
                      <button disabled={savingId === "__sweep"} onClick={sweepMissing} className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-50">
                        <RefreshCw className="h-4 w-4" /> Mark {data?.missing.length} absent
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="divide-y divide-ink-100 p-0">
                    {data?.missing.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-3 px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar s={staffById(m.id)} />
                          <div>
                            <p className="text-sm font-bold text-ink-900">{m.name}</p>
                            <p className="text-[11px] text-ink-400">{m.position} · {m.phone}</p>
                          </div>
                        </div>
                        <Badge tone="neutral">No check-in</Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader><CardTitle>Today's roster</CardTitle><CardDescription>Mark each staff member's attendance for {todayKey()}</CardDescription></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-ink-100">
                    {staff.map((s: any) => {
                      const today = data?.attendance.find((a) => a.staffId === s.id && a.date === todayKey());
                      return (
                        <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar s={s} />
                            <div>
<p className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-ink-900">{s.name}
                          {today?.clockedInAt && !today?.clockedOutAt ? <Badge tone="warning"><Clock className="h-3 w-3" /> On duty</Badge> : null}
                          {today?.source === "QR" ? <Badge tone="info">QR</Badge> : null}
                          {today?.needsReview ? <Badge tone="danger">Manager review</Badge> : null}
                        </p>
                              <p className="text-[11px] text-ink-400">{roleTitle(s.roleId) ?? s.position} · {s.shift}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <select value={today?.status ?? "PRESENT"} onChange={(e) => markAttendance(s.id, e.target.value, todayKey())} className="h-9 rounded-xl border border-ink-200 bg-white px-2 text-xs font-bold">
                              {ATT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {tab === "policy" && (
            <AttendancePolicyView rid={rid} policy={data?.policy ?? null} onRefresh={refresh} push={push} />
          )}

          {tab === "leave" && (
            <>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <CardTitle className="font-display text-lg font-bold text-ink-900">Leave management</CardTitle>
                <button onClick={() => setShowLeave(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-bold text-white hover:bg-brand-500">
                  <ClipboardList className="h-4 w-4" /> Apply leave
                </button>
              </div>
              <KpiRow stats={[
                { label: "Pending requests", value: String(data?.summary.leavePending ?? 0), hint: "awaiting decision", icon: <ClipboardList className="h-4 w-4" />, accent: true },
                { label: "Approved", value: String(data?.leaveRequests.filter((r) => r.status === "APPROVED").length ?? 0), hint: "all time", icon: <CheckCircle2 className="h-4 w-4" /> },
                { label: "Rejected", value: String(data?.leaveRequests.filter((r) => r.status === "REJECTED").length ?? 0), hint: "all time", icon: <XCircle className="h-4 w-4" /> },
              ]} />

              <Card className="mt-4">
                <CardHeader><CardTitle>Leave balances</CardTitle><CardDescription>Annual allotment vs days used this year</CardDescription></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-ink-100">
                    {staff.map((s: any, i: number) => {
                      const b = balanceOf(s.id);
                      return (
                        <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                          <div className="flex items-center gap-2">
                            <Avatar s={s} />
                            <div>
                              <p className="text-sm font-bold text-ink-900">{s.name} <span className="ml-1 font-mono text-[10px] text-ink-400">{empCode(i)}</span></p>
                              <p className="text-[11px] text-ink-400">{roleTitle(s.roleId) ?? s.position}</p>
                            </div>
                          </div>
                          <div className="text-xs">
                            <span className="font-bold text-ink-900">{b?.remaining ?? 0}</span><span className="text-ink-400"> left of {b?.annual ?? 20} </span>
                            <span className="mx-1 text-ink-200">|</span>
                            <span className="text-ink-400">{b?.used ?? 0} used</span>
                          </div>
                          <div className="h-2 w-40 overflow-hidden rounded-full bg-ink-100">
                            <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, ((b?.used ?? 0) / Math.max(1, b?.annual ?? 20)) * 100)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="mt-4">
                <CardHeader><CardTitle>Requests</CardTitle><CardDescription>Review and decide pending leave applications</CardDescription></CardHeader>
                <CardContent className="p-0">
                  <DataTable
                    columns={[
                      { key: "staff", header: "Staff", cell: (r: LeaveReq) => <span className="font-semibold text-ink-900">{staffById(r.staffId)?.name ?? r.staffId}</span> },
                      { key: "type", header: "Type", cell: (r: LeaveReq) => <Badge tone={STATUS_TONE[r.type] ?? "neutral"}>{r.type}</Badge> },
                      { key: "range", header: "Dates", cell: (r: LeaveReq) => <span className="text-xs text-ink-500">{formatDate(r.startDate)} → {formatDate(r.endDate)} · {r.days}d</span> },
                      { key: "reason", header: "Reason", cell: (r: LeaveReq) => <span className="text-xs text-ink-600">{r.reason}</span>, hideBelow: "md" },
                      { key: "status", header: "Status", cell: (r: LeaveReq) => <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{r.status}</Badge> },
                      { key: "actions", header: "", align: "right", cell: (r: LeaveReq) => r.status === "PENDING" ? (
                        <div className="flex justify-end gap-2">
                          <button disabled={savingId === r.id} onClick={() => decideLeave(r, true)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50">
                            <CheckCircle2 className="h-3 w-3" /> Approve
                          </button>
                          <button disabled={savingId === r.id} onClick={() => decideLeave(r, false)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                            <XCircle className="h-3 w-3" /> Reject
                          </button>
                        </div>
                      ) : <span className="text-[11px] text-ink-400">{r.decidedBy ?? "—"}</span>,
                      },
                    ]}
                    rows={data?.leaveRequests ?? []}
                    loading={loading}
                    empty="No leave requests yet."
                  />
                </CardContent>
              </Card>
            </>
          )}

          {tab === "performance" && (
            <Card>
              <CardHeader><CardTitle>Performance scores</CardTitle><CardDescription>Attendance rate (35%) blended with role KPIs (65%)</CardDescription></CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-ink-100">
                  {staff.map((s: any) => (
                    <PerfRowView key={s.id} s={s} perf={data ? data.performance[data.staff.indexOf(s)] ?? data.performance[0] : undefined} />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {tab === "permissions" && (
            <Card>
              <CardHeader>
                <CardTitle>Role permissions matrix</CardTitle>
                <CardDescription>Pick a level per role &amp; module — <b>F</b> full · <b>M</b> manage · <b>A</b> assigned · <b>V</b> view · <b>—</b> none. Changes apply to every staff member with that role (owner &amp; manager only).</CardDescription>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-ink-100">
                      <th className="sticky left-0 bg-white px-4 py-3 font-bold text-ink-400">Module</th>
                      {roles.map((r) => <th key={r.id} className="min-w-24 px-3 py-3 font-bold text-ink-500">{r.title}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.modules ?? []).map((mod) => (
                      <tr key={mod} className="border-b border-ink-50">
                        <td className="sticky left-0 bg-white px-4 py-2.5 font-semibold capitalize text-ink-700">{mod}</td>
                        {roles.map((r) => {
                          const lvl = r.perms.find((p) => p.module === mod)?.level ?? "none";
                          return (
                            <td key={r.id} className="px-3 py-2.5">
                              <select
                                value={lvl}
                                disabled={savingId === `rp-${r.id}-${mod}`}
                                onChange={(e) => saveRolePerm(r.id, mod, e.target.value)}
                                title={`${r.title} · ${mod} — edit level (owner & manager)`}
                                className={`h-7 w-16 cursor-pointer rounded-lg border bg-white text-center text-xs font-bold outline-none transition hover:border-brand-300 focus:border-brand-400 ${lvl === "full" ? "border-emerald-200 text-emerald-600" : lvl === "manage" ? "border-amber-200 text-amber-600" : lvl === "assigned" || lvl === "view" ? "border-sky-200 text-sky-600" : "border-ink-100 text-ink-300"}`}
                              >
                                {LEVEL_ORDER.map((lv) => <option key={lv} value={lv}>{LEVEL_LABEL[lv]}</option>)}
                              </select>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {sel && (
        <ProfileView
          s={sel} idx={staff.indexOf(sel)} data={data} roleTitle={roleTitle} roleDept={roleDept}
          onBack={() => setSelected(null)} onRefresh={refresh}
          onPhoto={uploadPhoto} onDoc={uploadDoc} onUpdate={updateStaff} savingId={savingId}
          onDecide={decideLeave} push={push}
        />
      )}

      <AddStaffModal open={showAdd} onClose={() => setShowAdd(false)} rid={rid} roles={roles} onSaved={() => { setShowAdd(false); refresh(); }} push={push} />
      <ApplyLeaveModal open={showLeave} onClose={() => setShowLeave(false)} staff={staff} onSaved={() => { setShowLeave(false); refresh(); }} push={push} />
    </>
  );
}

function Avatar({ s }: { s: any }) {
  const initials = (s.name ?? "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
  return s.profilePhoto ? (
    <img src={`/api/restaurant/staff/image?staffId=${s.id}`} alt={s.name} className="h-9 w-9 rounded-full object-cover" />
  ) : (
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{initials}</span>
  );
}

function AttendancePolicyView({ rid, policy, onRefresh, push }: { rid: string; policy: { dutyStart: string; graceMinutes: number; reviewWindowMinutes: number; absentAfterMinutes: number; autoMarkAbsent: boolean; blockAfterAbsent: boolean } | null; onRefresh: () => void; push: (m: string, k?: "error") => void }) {
  const [form, setForm] = React.useState({ dutyStart: "07:00", graceMinutes: 30, reviewWindowMinutes: 30, absentAfterMinutes: 60, autoMarkAbsent: true, blockAfterAbsent: true });
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (policy) setForm({ dutyStart: policy.dutyStart, graceMinutes: policy.graceMinutes, reviewWindowMinutes: policy.reviewWindowMinutes, absentAfterMinutes: policy.absentAfterMinutes, autoMarkAbsent: policy.autoMarkAbsent, blockAfterAbsent: policy.blockAfterAbsent });
  }, [policy]);
  const set = (k: keyof typeof form, v: string | number | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const num = (s: string) => {
    const v = Math.round(Number(s));
    return Number.isFinite(v) ? Math.max(0, Math.min(300, v)) : 0;
  };
  const reviewCap = form.graceMinutes + form.reviewWindowMinutes;
  const bands = [
    { label: "On time", rule: `Arrival before or at ${form.dutyStart}`, tone: "text-emerald-700 border-emerald-200 bg-emerald-50" },
    { label: "Late", rule: `Arrival within ${form.graceMinutes} min after duty start`, tone: "text-amber-700 border-amber-200 bg-amber-50" },
    { label: "Late / Manager review", rule: `Arrival ${form.graceMinutes}–${reviewCap} min late`, tone: "text-orange-700 border-orange-200 bg-orange-50" },
    { label: "Leave / Absent", rule: `Arrival later than ${form.absentAfterMinutes} min late — shift not counted`, tone: "text-red-700 border-red-200 bg-red-50" },
  ];
  const save = async (vals: typeof form) => {
    setBusy(true);
    try {
      await apiFetch("restaurant/staff/attend-policy?" + new URLSearchParams({ restaurantId: rid }), { method: "POST", body: JSON.stringify(vals) });
      push("Attendance policy saved for this branch.");
      onRefresh();
    } catch (e2) {
      push(e2 instanceof Error ? e2.message.replace(/^Error:\s*/, "") : "Could not save the policy.", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>{`This branch's scan policy`}</CardTitle><CardDescription>Applied to every QR attendance scan — each of your restaurants can set its own rule.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <Field label="Duty start" hint="The official start of the working day (24h)">
            <Input type="time" value={form.dutyStart} onChange={(e) => set("dutyStart", e.target.value)} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Grace (min)" hint="0–30 late → Late">
              <Input type="number" min={0} value={String(form.graceMinutes)} onChange={(e) => set("graceMinutes", num(e.target.value))} />
            </Field>
            <Field label="Review window (min)" hint="30–60 late → Late / review">
              <Input type="number" min={0} value={String(form.reviewWindowMinutes)} onChange={(e) => set("reviewWindowMinutes", num(e.target.value))} />
            </Field>
            <Field label="Absent after (min)" hint=">60 late → Leave/Absent">
              <Input type="number" min={0} value={String(form.absentAfterMinutes)} onChange={(e) => set("absentAfterMinutes", num(e.target.value))} />
            </Field>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-ink-100 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-bold text-ink-800">Auto-mark missing as Absent</p>
                <p className="text-[11px] text-ink-400">No check-in after the late window closes → Absent / Missing Attendance</p>
              </div>
              <Switch checked={form.autoMarkAbsent} onChange={(v) => set("autoMarkAbsent", v)} />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-ink-100 px-3.5 py-2.5">
              <div>
                <p className="text-sm font-bold text-ink-800">Ignore shifts past the absent cutoff</p>
                <p className="text-[11px] text-ink-400">Arrival beyond absentAfterMinutes is recorded but not counted as a paid shift</p>
              </div>
              <Switch checked={form.blockAfterAbsent} onChange={(v) => set("blockAfterAbsent", v)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button onClick={() => save(form)} disabled={busy} className="inline-flex items-center gap-1.5">
              <Save className="h-4 w-4" /> Save policy
            </Button>
            <Button variant="outline" onClick={() => save({ dutyStart: "07:00", graceMinutes: 30, reviewWindowMinutes: 30, absentAfterMinutes: 60, autoMarkAbsent: true, blockAfterAbsent: true })} disabled={busy} className="inline-flex items-center gap-1.5">
              <RotateCcw className="h-4 w-4" /> Reset to Foodailo default
            </Button>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>What a scan means</CardTitle><CardDescription>Live preview of how clock-ins are classified for this branch</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          {bands.map((b) => (
            <div key={b.label} className={`rounded-xl border px-4 py-3 ${b.tone}`}>
              <p className="text-sm font-bold">{b.label}</p>
              <p className="text-[11px] opacity-80">{b.rule}</p>
            </div>
          ))}
          <p className="pt-1 text-[11px] text-ink-400">
            Staff scan the branch QR to clock in and out; attendance + work hours are stored and reported to you automatically. Manual overrides in the Attendance tab always win.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function AttendanceQrPanel({ rid, staff, attendance }: {
  rid: string;
  staff: any[];
  attendance: { id: string; staffId: string; date: string; status: string; checkedIn?: string; checkedOut?: string; hours?: number; note?: string; approvedBy?: string; clockedInAt?: string; clockedOutAt?: string; source?: string }[];
}) {
  const { push } = useToast();
  const [rest, setRest] = React.useState<{ id: string; name: string } | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const target = `${baseUrl}/attend?restaurantId=${rid}`;

  React.useEffect(() => {
    let alive = true;
    apiFetch<{ restaurants: { id: string; name: string }[] }>("market")
      .then((d) => {
        if (!alive) return;
        setRest(d.restaurants.find((r) => r.id === rid) ?? null);
      })
      .catch(() => alive && setRest(null));
    return () => {
      alive = false;
    };
  }, [rid]);

  React.useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, target, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#17130E", light: "#FFFFFF" },
    }).catch(() => push("Could not render QR code.", "error"));
  }, [target, push]);

  const byId = (id: string) => staff.find((s) => s.id === id);
  const onDuty = attendance.filter((a) => a.clockedInAt && !a.clockedOutAt);
  const done = attendance.filter((a) => a.source === "QR" && a.clockedOutAt);

  const downloadPng = async () => {
    try {
      const data = await QRCode.toDataURL(target, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
      const a = document.createElement("a");
      a.href = data;
      a.download = `${(rest?.name ?? "restaurant").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-attendance-qr.png`;
      a.click();
      push("Attendance QR downloaded.");
    } catch {
      push("Could not download QR.", "error");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(target);
      push("Attendance scan link copied.");
    } catch {
      push("Could not copy link.", "error");
    }
  };

  const printQr = async () => {
    try {
      const data = await QRCode.toDataURL(target, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
      const name = rest?.name ?? "Restaurant";
      const html = `<!doctype html><html><head><title>${name} · Attendance QR</title><style>
        body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;margin:0;padding:24px;background:#fff;text-align:center}
        h1{font-size:20px;margin:0 0 2px} p{font-size:11px;color:#6b7280;margin:0 0 16px}
        .code{border:2px solid #17130E;border-radius:16px;padding:24px;display:inline-block;background:#fff}
        img{width:260px;height:260px} .steps{font-size:12px;color:#374151;margin-top:12px;line-height:1.7}
        </style></head><body>
        <h1>${name} — Staff attendance</h1><p>Scan to clock in / clock out · printed ${new Date().toLocaleString()}</p>
        <div class="code"><img src="${data}" alt="Attendance QR" />
        <div class="steps">1 &middot; Scan at the start of your shift<br/>2 &middot; Re-scan when your duty ends<br/>3 &middot; Attendance + hours reported to the manager</div>
        </div></body></html>`;
      const win = window.open("", "_blank");
      if (!win) {
        push("Pop-ups blocked — allow pop-ups to print.", "error");
        return;
      }
      win.document.write(html);
      win.document.close();
      push("Attendance QR print sheet opened.");
    } catch {
      push("Could not build print sheet.", "error");
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">QR attendance</h2>
          <p className="mt-0.5 text-xs text-ink-400">One scannable code per branch — staff clock in & out by scanning it.</p>
        </div>
        <Badge tone={onDuty.length ? "warning" : "neutral"}><QrCode className="h-3.5 w-3.5" /> {onDuty.length} on duty right now</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Branch attendance QR</CardTitle>
            <CardDescription>Post it at the entrance or staff terminal</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink-200 bg-cream/60 p-6">
              {rest ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <Store className="h-4 w-4 text-brand-600" /> {rest.name}
                </div>
              ) : (
                <p className="text-sm text-ink-400">Loading…</p>
              )}
              <canvas ref={canvasRef} className="rounded-xl bg-white p-2 shadow-card" />
              <p className="max-w-full break-all text-center font-mono text-[11px] text-ink-400">{target}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={downloadPng}><Download className="h-4 w-4" /> Download</Button>
                <Button size="sm" variant="outline" onClick={printQr}><Printer className="h-4 w-4" /> Print</Button>
                <Button size="sm" variant="outline" onClick={copyLink}><Link2 className="h-4 w-4" /> Copy link</Button>
                <Button size="sm" variant="ghost" href={target} target="_blank"><ExternalLink className="h-4 w-4" /> Preview</Button>
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-xs text-brand-800">
              Employee scans → opens <code className="font-mono">/attend?restaurantId=…</code> → signs in with phone + PIN → clocks in. Scanning again ends the duty; attendance & hours are stored and reported here.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>On duty right now</CardTitle>
              <CardDescription>Live from QR clock-ins today</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {onDuty.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-ink-400">No one has clocked in via QR yet today.</p>
              ) : (
                <div className="divide-y divide-ink-100">
                  {onDuty.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar s={byId(a.staffId) ?? { name: a.staffId }} />
                        <div>
                          <p className="text-sm font-bold text-ink-900">{byId(a.staffId)?.name ?? a.staffId}</p>
                          <p className="text-[11px] text-ink-400">{a.checkedIn} · {a.note ?? a.status}</p>
                        </div>
                      </div>
                      <Badge tone="warning"><Clock className="h-3 w-3" /> On duty</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Completed QR shifts</CardTitle>
              <CardDescription>Clock-out punches reported to you today</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {done.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-ink-400">No finished QR shifts yet.</p>
              ) : (
                <div className="divide-y divide-ink-100">
                  {done.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                      <div>
                        <p className="text-sm font-bold text-ink-900">{byId(a.staffId)?.name ?? a.staffId}</p>
                        <p className="text-[11px] text-ink-400">{a.checkedIn} → {a.checkedOut} · {a.note}</p>
                      </div>
                      <Badge tone="success">{a.hours ?? 0}h · {a.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function PerfRowView({ s, perf }: { s: any; perf?: PerfRow }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex items-center gap-3">
        <Avatar s={s} />
        <div>
          <p className="text-sm font-bold text-ink-900">{s.name}</p>
          <p className="text-[11px] text-ink-400">{perf?.roleTitle ?? s.position}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        {perf?.kpis?.slice(0, 2).map((k) => (
          <div key={k.label} className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-ink-400">{k.label}</p>
            <p className="text-xs font-bold text-ink-800">{k.value}</p>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <span className="text-2xl font-bold text-ink-900">{perf?.score ?? 0}</span>
          {perf?.trendDir === "up" ? <TrendingUp className="h-4 w-4 text-emerald-500" /> : <TrendingDown className="h-4 w-4 text-red-400" />}
        </div>
      </div>
    </div>
  );
}

interface ProfileProps {
  s: any;
  idx: number;
  data: StaffHubData | null;
  roleTitle: (id?: string) => string | undefined;
  roleDept: (id?: string) => string | undefined;
  onBack: () => void;
  onRefresh: () => void;
  onPhoto: (staffId: string, file: File) => void;
  onDoc: (staffId: string, type: string, file: File) => void;
  onUpdate: (staffId: string, patch: Record<string, unknown>) => Promise<boolean>;
  savingId: string | null;
  onDecide: (r: LeaveReq, approve: boolean) => void;
  push: (m: string, k?: "error") => void;
}

function ProfileView({ s, idx, data, roleTitle, roleDept, onBack, onRefresh, onPhoto, onDoc, onUpdate, savingId, onDecide, push }: ProfileProps) {
  const [edit, setEdit] = React.useState(false);
  const [roleDraft, setRoleDraft] = React.useState(s.roleId ?? "");
  React.useEffect(() => { setRoleDraft(s.roleId ?? ""); }, [s?.roleId]);
  const roles = data?.roles ?? [];
  const [form, setForm] = React.useState({
    email: s.email ?? "", phone: s.phone ?? "", emergencyContact: s.emergencyContact ?? "",
    department: s.department ?? "", dutySchedule: s.dutySchedule ?? "", weeklyHoliday: s.weeklyHoliday ?? "",
    employmentType: s.employmentType ?? "FULL_TIME", salary: String(s.salary ?? 0),
  });
  const [showDocs, setShowDocs] = React.useState(false);
  const [docName, setDocName] = React.useState("");
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [respInput, setRespInput] = React.useState("");
  const [editRespIdx, setEditRespIdx] = React.useState<number | null>(null);
  const [editRespText, setEditRespText] = React.useState("");
  const [respBusy, setRespBusy] = React.useState(false);
  const myAttendance = data?.attendance.filter((a) => a.staffId === s.id) ?? [];
  const today = todayKey();
  const todayRec = myAttendance.find((a) => a.date === today);
  const rowCount = myAttendance.filter((a) => a.status !== "HOLIDAY").length;
  const attendedCount = myAttendance.filter((a) => a.status === "PRESENT" || a.status === "LATE" || a.status === "LATE_REVIEW").length;
  const attRate = rowCount ? Math.round((attendedCount / rowCount) * 100) : 100;
  const bal = data?.leaveBalances.find((b) => b.staffId === s.id);
  const myPerf = data ? data.performance[data.staff.findIndex((x) => x.id === s.id)] ?? data.performance[0] : undefined;
  const myLeaves = data?.leaveRequests.filter((r) => r.staffId === s.id) ?? [];
  const invite = data?.invites.find((i) => i.staffId === s.id);
  const [resending, setResending] = React.useState(false);
  const [copiedTok, setCopiedTok] = React.useState<string | null>(null);

  const resendInvite = async () => {
    setResending(true);
    try {
      const r = await apiFetch<{ invite: any }>("restaurant/staff/invite/send", { method: "POST", body: JSON.stringify({ staffId: s.id, channels: invite?.channels ?? ["SMS"] }) });
      push(`Invitation re-sent via ${r.invite.channels.join(" + ")}.`);
      onRefresh();
    } catch {
      push("Could not re-send the invitation.", "error");
    } finally {
      setResending(false);
    }
  };

  const copyInviteLink = async (token: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/activate?token=${token}`);
      setCopiedTok(token);
      setTimeout(() => setCopiedTok(null), 1600);
    } catch {
      push("Could not copy link.", "error");
    }
  };

  const save = async () => {
    const ok = await onUpdate(s.id, {
      roleId: roleDraft,
      email: form.email, phone: form.phone, emergencyContact: form.emergencyContact,
      department: form.department, dutySchedule: form.dutySchedule, weeklyHoliday: form.weeklyHoliday,
      employmentType: form.employmentType, salary: Number(form.salary) || 0,
    });
    if (ok) setEdit(false);
  };

  const addDoc = async () => {
    if (!docName.trim()) return;
    const ok = await onUpdate(s.id, { addDocument: docName.trim() });
    if (ok) { setDocName(""); setShowDocs(false); }
  };

  const addResp = async () => {
    const v = respInput.trim();
    if (!v) return;
    setRespBusy(true);
    const ok = await onUpdate(s.id, { addResponsibility: v });
    if (ok) setRespInput("");
    setRespBusy(false);
  };

  const editResp = (i: number) => {
    setEditRespIdx(i);
    setEditRespText((s.responsibilities ?? [])[i] ?? "");
  };

  const saveResp = async () => {
    if (editRespIdx === null || !editRespText.trim()) return;
    const list = [...(s.responsibilities ?? [])];
    list[editRespIdx] = editRespText.trim();
    const ok = await onUpdate(s.id, { responsibilities: list });
    if (ok) { setEditRespIdx(null); setEditRespText(""); }
  };

  const removeResp = async (i: number) => {
    const list = [...(s.responsibilities ?? [])];
    list.splice(i, 1);
    await onUpdate(s.id, { responsibilities: list });
  };

  const setPerm = async (module: string, level: string) => {
    const overrides = (s.permissions ?? []).filter((p: any) => p.module !== module);
    overrides.push({ module, level });
    await onUpdate(s.id, { permissions: overrides });
  };

  const resetPerms = async () => {
    await onUpdate(s.id, { permissions: [] });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink-950/40 p-4 backdrop-blur-sm" onClick={onBack}>
      <div className="mt-6 w-full max-w-4xl rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-ink-100 px-6 py-4">
          <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-500 hover:text-ink-900">
            <ArrowLeft className="h-4 w-4" /> Back to roster
          </button>
          <div className="flex items-center gap-2">
            <Badge tone={STATUS_TONE[s.status] ?? "neutral"}>{s.status}</Badge>
            <button onClick={() => setEdit((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-1.5 text-xs font-bold text-ink-600 hover:bg-ink-50">
              <Pencil className="h-3.5 w-3.5" /> {edit ? "Cancel edit" : "Edit"}
            </button>
          </div>
        </div>

        {invite && (
          <div className={`mx-6 my-1 rounded-xl border ${invite.status === "ACCEPTED" ? "border-success/30 bg-green-50" : "border-amber-200 bg-amber-50"} px-4 py-3`}>
            {invite.status === "ACCEPTED" ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="flex items-center gap-1.5 font-bold text-green-800"><CheckCircle2 className="h-4 w-4" /> Activated {invite.acceptedAt ? formatDate(invite.acceptedAt) : ""}{invite.acceptedBy ? ` · ${invite.acceptedBy}` : ""}</p>
                <span className="text-xs text-green-700">They can log in with their phone + PIN at /login.</span>
              </div>
            ) : s.status === "INVITED" ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p className="flex items-center gap-1.5 font-bold text-amber-800"><Clock className="h-4 w-4" /> Invitation pending — not yet activated</p>
                  <span className="text-xs text-amber-700">sent {formatDate(invite.sentAt)} · expires {formatDate(invite.expiresAt)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {invite.channels.map((c) => <Badge key={c} tone="warning">{c === "WHATSAPP" ? "WhatsApp" : c}</Badge>)}
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-lg border border-amber-200 bg-white/70 px-2.5 py-1.5 text-xs font-semibold text-amber-800">{`/activate?token=${invite.token}`}</code>
                    <button onClick={() => copyInviteLink(invite.token)} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-ink-800">{copiedTok === invite.token ? "Copied ✓" : "Copy"}</button>
                    <button onClick={resendInvite} disabled={resending} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100 disabled:opacity-50">
                      <RefreshCw className="h-3 w-3" /> {resending ? "Sending…" : "Re-send"}
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-amber-700">The employee opens the link, creates a 4+ digit PIN, and lands on the staff dashboard.</p>
              </div>
            ) : null}
          </div>
        )}

        <div className="flex flex-wrap items-start gap-5 px-6 py-5">
          <div className="relative">
            <div className="h-20 w-20 overflow-hidden rounded-2xl bg-brand-50">
              {s.profilePhoto ? <img src={`/api/restaurant/staff/image?staffId=${s.id}`} alt={s.name} className="h-full w-full object-cover" /> : (
                <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-brand-600">{s.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPhoto(s.id, f); e.currentTarget.value = ""; }} />
            <button disabled={savingId === `photo-${s.id}`} onClick={() => fileRef.current?.click()} className="absolute -bottom-2 -right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink-900 text-white shadow hover:bg-ink-800 disabled:opacity-50" title="Upload photo">
              <Upload className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-lg font-bold text-ink-900">{s.name}</h3>
              <span className="font-mono text-[10px] text-ink-400">{empCode(idx)}</span>
            </div>
            <p className="text-sm font-semibold text-ink-600">{roleTitle(s.roleId) ?? s.position ?? s.role}</p>
            <p className="mt-1 text-xs text-ink-400">{s.department ?? roleDept(s.roleId) ?? "—"} · {s.shift} shift · Joined {formatDate(s.joinedAt)}</p>
            {edit && (
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-brand-600">Role</label>
                  <select
                    value={roleDraft}
                    onChange={(e) => setRoleDraft(e.target.value)}
                    className="h-9 w-full rounded-xl border border-brand-300 bg-white px-3 text-xs font-bold text-brand-700 focus:border-brand-400"
                  >
                    {!roles.some((r) => r.id === roleDraft) && <option value={roleDraft}>{roleTitle(roleDraft) ?? roleDraft}</option>}
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.title} · {r.department}</option>)}
                  </select>
                </div>
                <input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="Email" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
                <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="Phone" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
                <input value={form.emergencyContact} onChange={(e) => setForm((f) => ({ ...f, emergencyContact: e.target.value }))} placeholder="Emergency contact" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
                <input value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} placeholder="Department" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
                <input value={form.dutySchedule} onChange={(e) => setForm((f) => ({ ...f, dutySchedule: e.target.value }))} placeholder="Duty schedule" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
                <input value={form.weeklyHoliday} onChange={(e) => setForm((f) => ({ ...f, weeklyHoliday: e.target.value }))} placeholder="Weekly holiday" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
                <select value={form.employmentType} onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))} className="h-9 rounded-xl border border-ink-200 bg-white px-3 text-xs">
                  {["FULL_TIME", "PART_TIME", "CONTRACT"].map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
                </select>
                <input value={form.salary} onChange={(e) => setForm((f) => ({ ...f, salary: e.target.value }))} placeholder="Salary (Rs.)" className="h-9 rounded-xl border border-ink-200 px-3 text-xs" />
              </div>
            )}
          </div>
          <div className="flex gap-2">
            {myPerf && (
              <div className="rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 px-4 py-2.5 text-center text-white">
                <p className="text-2xl font-bold">{myPerf.score}</p>
                <p className="text-[10px] uppercase tracking-wide opacity-80">Perf</p>
              </div>
            )}
            <div className="rounded-xl bg-ink-50 px-4 py-2.5 text-center">
              <p className="text-2xl font-bold text-ink-900">{attRate}%</p>
              <p className="text-[10px] uppercase tracking-wide text-ink-400">Attendance</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 px-6 pb-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Employment</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <FieldRow k="Email" v={s.email ?? "—"} />
              <FieldRow k="Phone" v={s.phone ?? "—"} />
              <FieldRow k="Emergency contact" v={s.emergencyContact ?? "—"} />
              <FieldRow k="Employment type" v={(s.employmentType ?? "FULL_TIME").replace("_", " ")} />
              <FieldRow k="Monthly salary" v={`Rs. ${(s.salary ?? 0).toLocaleString("en-IN")}`} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Schedule</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <FieldRow k="Shift" v={s.shift ?? "—"} />
              <FieldRow k="Duty schedule" v={s.dutySchedule ?? "—"} />
              <FieldRow k="Weekly holiday" v={s.weeklyHoliday ?? "—"} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Responsibilities</CardTitle><CardDescription>Tap the pencil to edit, ✕ to remove, and use the box to add more</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              <ul className="space-y-1.5">
                {(s.responsibilities?.length ? s.responsibilities : []).map((r: string, i: number) => (
                  <li key={i} className="group flex items-center gap-2 rounded-lg border border-ink-100 px-2.5 py-1.5 text-xs text-ink-600">
                    {editRespIdx === i ? (
                      <>
                        <input
                          autoFocus value={editRespText} onChange={(e) => setEditRespText(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") saveResp(); if (e.key === "Escape") setEditRespIdx(null); }}
                          placeholder="Responsibility" className="h-7 flex-1 rounded-lg border border-brand-300 px-2 text-xs outline-none focus:border-brand-400"
                        />
                        <button onClick={saveResp} className="text-[11px] font-bold text-brand-600 hover:underline">Save</button>
                      </>
                    ) : (
                      <>
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                        <span className="flex-1">{r}</span>
                        <button onClick={() => editResp(i)} className="text-ink-300 opacity-0 transition hover:text-ink-600 group-hover:opacity-100"><Pencil className="h-3 w-3" /></button>
                        <button onClick={() => removeResp(i)} className="text-ink-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"><XCircle className="h-3.5 w-3.5" /></button>
                      </>
                    )}
                  </li>
                ))}
                {!s.responsibilities?.length && !editRespIdx && <p className="text-xs text-ink-400">No responsibilities listed.</p>}
              </ul>
              <div className="flex gap-2 pt-1">
                <input
                  value={respInput} onChange={(e) => setRespInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") addResp(); }}
                  placeholder="Add a responsibility…" className="h-8 flex-1 rounded-lg border border-ink-200 px-2.5 text-xs outline-none focus:border-brand-400"
                />
                <button onClick={addResp} disabled={respBusy} className="inline-flex items-center gap-1 rounded-lg bg-ink-900 px-3 text-xs font-bold text-white hover:bg-ink-800 disabled:opacity-50">
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2">
              <CardTitle>Documents</CardTitle>
              <button onClick={() => setShowDocs(true)} className="text-xs font-bold text-brand-600 hover:underline">+ Add other</button>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {(["CONTRACT", "GOV_ID"] as const).map((dt) => {
                  const label = dt === "CONTRACT" ? "Employment contract" : "Government ID proof";
                  const busy = savingId === `doc-${s.id}-${dt}`;
                  const existing = s.documents?.find((d: any) => d.name.toLowerCase() === label.toLowerCase());
                  return (
                    <label key={dt} className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-3 py-3 text-center transition ${existing?.fileKey ? "border-emerald-300 bg-emerald-50/50 text-emerald-800" : "border-ink-200 bg-ink-50/50 text-ink-500 hover:border-brand-300 hover:bg-brand-50"}`}>
                      <input type="file" accept=".pdf,image/*" className="hidden" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) onDoc(s.id, dt, f); e.currentTarget.value = ""; }} />
                      <Upload className="h-4 w-4" />
                      <span className="text-[11px] font-bold">{busy ? "Uploading…" : existing?.fileKey ? "Replace" : "Upload"}</span>
                      <span className="text-[10px] opacity-70">{label}</span>
                    </label>
                  );
                })}
              </div>
              {s.documents?.map((d: any) => (
                <div key={d.id} className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                    <span className="truncate text-xs font-semibold text-ink-700">{d.name}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {d.fileKey ? (
                      <a href={`/api/restaurant/staff/document?staffId=${s.id}&docId=${d.id}`} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-brand-600 hover:underline">View</a>
                    ) : <span className="text-[11px] text-ink-300">no file</span>}
                    <Badge tone={STATUS_TONE[d.status] ?? "neutral"}>{d.status}</Badge>
                  </div>
                </div>
              ))}
              {!s.documents?.length && <p className="text-xs text-ink-400">No documents on file.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Leave balance</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <FieldRow k="Annual allotment" v={String(bal?.annual ?? 20) + " days"} />
              <FieldRow k="Used" v={String(bal?.used ?? 0) + " days"} />
              <FieldRow k="Remaining" v={`${bal?.remaining ?? 0} days`} />
              <p className="pt-1 text-[11px] text-ink-400">{myLeaves.length} applications on file.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <CardTitle>Permissions</CardTitle>
                <CardDescription>Access level per module — overrides the role default</CardDescription>
              </div>
              <button onClick={resetPerms} className="text-xs font-bold text-ink-500 hover:text-red-500 hover:underline">Reset to role</button>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {(data?.permissionMap[s.id] ?? []).map((p: any) => {
                const custom = p.source === "custom";
                return (
                  <div key={p.module} className="flex items-center justify-between gap-2 rounded-lg border border-ink-100 px-3 py-1.5">
                    <span className="flex items-center gap-1.5 text-xs font-semibold capitalize text-ink-700">
                      {p.module}
                      {custom && <Badge tone="brand">custom</Badge>}
                    </span>
                    <select
                      value={p.level} onChange={(e) => setPerm(p.module, e.target.value)}
                      className={`h-7 rounded-lg border bg-white px-2 text-xs font-bold outline-none ${custom ? "border-brand-300 text-brand-700" : "border-ink-200 text-ink-600"}`}
                    >
                      {LEVEL_ORDER.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                    </select>
                  </div>
                );
              })}
              {!data?.permissionMap[s.id]?.length && <p className="text-xs text-ink-400">No permission data.</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Recent activity</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(data?.activity.filter((a) => a.staffId === s.id).slice(0, 5) ?? []).map((a) => (
                <div key={a.id} className="flex items-start gap-2 text-xs">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />
                  <div>
                    <p className="text-ink-600">{a.text}</p>
                    <p className="text-[10px] text-ink-400">{formatDate(a.at)}</p>
                  </div>
                </div>
              ))}
              {!data?.activity.filter((a) => a.staffId === s.id).length && <p className="text-xs text-ink-400">No recent activity.</p>}
            </CardContent>
          </Card>
        </div>

        {edit && (
          <div className="flex justify-end gap-2 border-t border-ink-100 px-6 py-4">
            <button onClick={() => setEdit(false)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
            <button onClick={save} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Save changes</button>
          </div>
        )}
      </div>

      {showDocs && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-ink-950/40 p-4" onClick={() => setShowDocs(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="mb-3 text-sm font-bold text-ink-900">Add document</p>
            <input value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="e.g. PAN card, contract" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setShowDocs(false)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600">Cancel</button>
              <button onClick={addDoc} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white">Add</button>
            </div>
          </div>
        </div>
      )}
      {todayRec && todayRec.status !== "HOLIDAY" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-5 py-3">
          <span className="text-xs text-ink-500">Today: <Badge tone={STATUS_TONE[todayRec.status] ?? "neutral"}>{todayRec.status}</Badge> {todayRec.checkedIn && `· ${todayRec.checkedIn} in`} {todayRec.checkedOut && `· ${todayRec.checkedOut} out`} {todayRec.hours ? `· ${todayRec.hours}h` : ""}</span>
        </div>
      )}
    </div>
  );
}

function FieldRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-ink-50 py-1 last:border-0">
      <span className="text-xs text-ink-400">{k}</span>
      <span className="text-xs font-semibold text-ink-800">{v}</span>
    </div>
  );
}

const INVITE_CHANNELS = ["SMS", "WHATSAPP", "EMAIL"] as const;

function AddStaffModal({ open, onClose, rid, roles, onSaved, push }: { open: boolean; onClose: () => void; rid: string; roles: { id: string; title: string; department: string }[]; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [form, setForm] = React.useState({ name: "", phone: "", email: "", position: "Server", shift: "AFTERNOON", salary: "", roleId: "", invite: true, channels: ["SMS"] as string[] });
  const [saving, setSaving] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [sent, setSent] = React.useState<{ link: string; name: string; channels: string[] } | null>(null);

  const toggleChannel = (c: string) =>
    setForm((f) => ({ ...f, channels: f.channels.includes(c) ? f.channels.filter((x) => x !== c) : [...f.channels, c] }));

  const save = () => {
    if (!form.name.trim() || !form.phone.trim()) return push("Name and phone are required.", "error");
    if (form.invite && form.channels.length === 0) return push("Pick at least one delivery channel for the invitation.", "error");
    setSaving(true);
    apiFetch<{ staff: any; invite: any; inviteLink: string | null }>("restaurant/staff", {
      method: "POST",
      body: JSON.stringify({
        restaurantId: rid, name: form.name.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined,
        position: form.position, shift: form.shift, salary: Number(form.salary) || 0, roleId: form.roleId || undefined,
        invite: form.invite, channels: form.channels,
      }),
    })
      .then((r) => {
        if (r.invite && r.inviteLink) {
          setSent({ link: r.inviteLink, name: r.staff.name, channels: (r.invite.channels ?? []) });
          push(`Invitation sent to ${r.staff.name} via ${(r.invite.channels ?? []).join(" + ")}.`);
        } else {
          push("Staff added.");
          onSaved();
        }
      })
      .catch(() => push("Could not add staff (demo API).", "error"))
      .finally(() => setSaving(false));
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${sent!.link}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      push("Could not copy link.", "error");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={sent ? "Invitation sent" : "Add staff"} size="sm"
      footer={sent ? (
        <div className="flex w-full justify-end gap-2">
          <button onClick={() => { setSent(null); setForm((f) => ({ ...f, name: "", phone: "", email: "", invite: true, channels: ["SMS"] })); }} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Add another</button>
          <button onClick={onSaved} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">Done</button>
        </div>
      ) : (
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            <UserPlus className="h-4 w-4" /> {saving ? (form.invite ? "Inviting…" : "Adding…") : form.invite ? "Send invitation" : "Add staff"}
          </button>
        </div>
      )}>
      {sent ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-success/30 bg-green-50 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-bold text-green-800"><CheckCircle2 className="h-4 w-4" /> Invitation on its way</p>
            <p className="mt-1 text-xs text-green-700">
              {sent.name} will receive a link via {sent.channels.join(" + ")}. They open it, create a PIN, and land on the staff dashboard.
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Activation link (demo: copy & send)</label>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl border border-ink-200 bg-ink-50 px-3 py-2 text-xs font-semibold text-brand-700">{sent.link}</code>
              <button onClick={copyLink} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-ink-900 px-3 py-2 text-xs font-bold text-white hover:bg-ink-800">{copied ? "Copied ✓" : "Copy"}</button>
            </div>
          </div>
          <p className="text-[11px] text-ink-400">The invite expires in 7 days. Re-send anytime from the staff profile.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Full name</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Gopal Maharjan" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Role</label>
            <select value={form.roleId} onChange={(e) => setForm((f) => ({ ...f, roleId: e.target.value }))} className="h-10 w-full rounded-xl border border-brand-200 bg-white px-3 text-sm font-semibold text-brand-700">
              <option value="">Auto — from position</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.title} · {r.department}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Position</label>
            <select value={form.position} onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {["Manager", "Head Chef", "Line Cook", "Kitchen Helper", "Cashier", "Server", "Runner", "Accountant"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Phone</label>
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="98xxxxxxxx" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Email {form.invite && <span className="normal-case text-ink-300">(opt.)</span>}</label>
              <input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="name@…" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Salary</label>
              <input value={form.salary} onChange={(e) => setForm((f) => ({ ...f, salary: e.target.value }))} placeholder="e.g. 25000" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Shift</label>
              <select value={form.shift} onChange={(e) => setForm((f) => ({ ...f, shift: e.target.value }))} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
                {["MORNING", "AFTERNOON", "EVENING"].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-ink-100 p-3">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink-700">Send invitation<span className="ml-1.5 font-medium text-ink-400">SMS / WhatsApp / Email with an activation link</span></span>
              <span className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${form.invite ? "bg-brand-600" : "bg-ink-200"}`} onClick={() => setForm((f) => ({ ...f, invite: !f.invite }))}>
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${form.invite ? "translate-x-5" : "translate-x-0.5"}`} />
              </span>
            </label>
            {form.invite && (
              <div className="mt-3 flex flex-wrap gap-2">
                {INVITE_CHANNELS.map((c) => (
                  <button key={c} onClick={() => toggleChannel(c)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${form.channels.includes(c) ? "bg-brand-600 text-white" : "bg-ink-50 text-ink-500 hover:bg-ink-100"}`}>
                    {c === "WHATSAPP" ? "WhatsApp" : c === "EMAIL" ? "Email" : "SMS"}
                  </button>
                ))}
                {form.channels.length === 0 && <span className="text-[11px] text-ink-400">Choose the medium the employee will get the invite on.</span>}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function ApplyLeaveModal({ open, onClose, staff, onSaved, push }: { open: boolean; onClose: () => void; staff: any[]; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [form, setForm] = React.useState({ staffId: staff[0]?.id ?? "", type: "ANNUAL", startDate: todayKey(), endDate: todayKey(), reason: "" });
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (open && !form.staffId && staff[0]) setForm((f) => ({ ...f, staffId: staff[0].id })); }, [open, staff, form.staffId]);
  const save = () => {
    if (!form.reason.trim()) return push("Reason is required.", "error");
    setSaving(true);
    apiFetch("restaurant/staff/leave", { method: "POST", body: JSON.stringify(form) })
      .then(() => { push("Leave request submitted (pending approval)."); onSaved(); })
      .catch((e) => push(e instanceof Error && e.message ? e.message : "Could not apply leave.", "error"))
      .finally(() => setSaving(false));
  };
  return (
    <Modal open={open} onClose={onClose} title="Apply leave" size="sm"
      footer={<div className="flex w-full justify-end gap-2">
        <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
          <ClipboardList className="h-4 w-4" /> {saving ? "Submitting…" : "Submit request"}
        </button>
      </div>}>
      <div className="grid gap-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Staff member</label>
          <select value={form.staffId} onChange={(e) => setForm((f) => ({ ...f, staffId: e.target.value }))} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.position})</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Type</label>
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {["ANNUAL", "SICK", "EMERGENCY", "PLANNED", "UNPAID"].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">From</label>
            <input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">To</label>
            <input type="date" value={form.endDate} onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Reason</label>
          <textarea value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} rows={3} placeholder="Short reason for the leave" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
        </div>
      </div>
    </Modal>
  );
}