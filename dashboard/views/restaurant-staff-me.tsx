"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { formatDate } from "@/lib/utils";
import { FileText, CalendarCheck2, KeyRound, ShieldCheck, BriefcaseBusiness, TrendingUp, TrendingDown, Phone, Mail, Clock, CircleDollarSign } from "lucide-react";

type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark";

const ATT_TONE: Record<string, Tone> = { PRESENT: "success", LATE: "warning", ABSENT: "danger", LEAVE: "info", HALF_DAY: "neutral", HOLIDAY: "neutral", OVERTIME: "brand" };
const DOC_TONE: Record<string, Tone> = { VALID: "success", PENDING: "warning", EXPIRED: "danger" };
const LEAVE_TONE: Record<string, Tone> = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" };
const LEVEL_ORDER = ["none", "view", "assigned", "manage", "full"] as const;
const LEVEL_TONE: Record<string, Tone> = { none: "neutral", view: "info", assigned: "brand", manage: "warning", full: "success" };
const LEVEL_LABEL: Record<string, string> = { none: "—", view: "View", assigned: "Assigned", manage: "Manage", full: "Full" };

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[11px] text-ink-400">{k}</span>
      <span className="text-right text-xs font-semibold text-ink-800">{v}</span>
    </div>
  );
}

export function MyStaffProfile({ rid }: { rid?: string }) {
  const [data, setData] = React.useState<any>(null);
  const [err, setErr] = React.useState<string | null>(null);
  React.useEffect(() => {
    apiFetch<any>(`restaurant/staff/me${rid ? `?restaurantId=${rid}` : ""}`)
      .then((d) => setData(d))
      .catch((e: any) => setErr(e?.message ?? "Could not load your profile."));
  }, [rid]);

  if (err) {
    return (
      <Card>
        <CardHeader><CardTitle>Staff profile</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-red-500">{err}</p></CardContent>
      </Card>
    );
  }
  if (!data) return <Skeleton className="h-64 w-full rounded-2xl" />;

  const s = data.staff;
  const initials = (s.name ?? "?").split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase();
  const bal = data.leaveBalance ?? { annual: 20, used: 0, remaining: 20 };
  const perf = data.performance;
  const todayRows = data.today ?? [];
  const mainShift = todayRows.find((a: any) => !!a.shift);
  const monthly = data.attendance ?? [];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          {s.profilePhoto ? (
            <img src={`/api/restaurant/staff/image?staffId=${s.id}`} alt={s.name} className="h-16 w-16 rounded-full object-cover" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">{initials}</span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-ink-900">{s.name}</h2>
              <Badge tone="success">{s.status}</Badge>
              {data.roleDef && <Badge tone="brand">{data.roleDef.title}</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-ink-400">
              {s.position} · {s.department} · Staff ID {s.id}
              {data.restaurant ? ` · ${data.restaurant.name}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-6">
            {perf ? (
              <>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">Attendance rate</p>
                  <p className="text-lg font-bold text-ink-900">{perf.attendanceRate}%</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">Performance</p>
                  <p className="flex items-center justify-end gap-1 text-lg font-bold text-ink-900">
                    {perf.score}
                    {perf.trendDir === "up" ? <TrendingUp className="h-4 w-4 text-emerald-500" /> : <TrendingDown className="h-4 w-4 text-red-400" />}
                  </p>
                </div>
              </>
            ) : (
              <Skeleton className="h-10 w-28" />
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>My details</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Row k="Phone" v={<span className="inline-flex items-center gap-1"><Phone className="h-3 w-3 text-ink-400" />{s.phone}</span>} />
            <Row k="Email" v={<span className="inline-flex items-center gap-1"><Mail className="h-3 w-3 text-ink-400" />{s.email}</span>} />
            <Row k="Joined" v={formatDate(s.joinedAt)} />
            <Row k="Employment" v={s.employmentType} />
            <Row k="Shift" v={<span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-ink-400" />{s.shift}</span>} />
            <Row k="Weekly holiday" v={s.weeklyHoliday} />
            <Row k="Salary" v={<span className="inline-flex items-center gap-1"><CircleDollarSign className="h-3 w-3 text-ink-400" />NPR {s.salary?.toLocaleString("en-IN") ?? "—"}</span>} />
            <Row k="Emergency contact" v={s.emergencyContact ?? "—"} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Today</CardTitle><CardDescription>{monthly.length} on record this month</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {todayRows.length === 0 && <p className="text-xs text-ink-400">No attendance recorded today yet.</p>}
            {todayRows.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2">
                <div>
                  <p className="text-xs font-bold text-ink-800">{a.shift ? `${a.shift} shift` : formatDate(a.date)}</p>
                  {a.note && <p className="text-[11px] text-ink-400">{a.note}</p>}
                </div>
                <Badge tone={ATT_TONE[a.status] ?? "neutral"}>{a.status}</Badge>
              </div>
            ))}
            {mainShift && <p className="text-[11px] text-ink-400">{mainShift.clockIn ? `Clocked in ${formatDate(mainShift.clockIn)}` : ""}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle><span className="inline-flex items-center gap-1.5"><BriefcaseBusiness className="h-4 w-4 text-brand-600" />Responsibilities</span></CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {(s.responsibilities ?? []).map((r: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-xs text-ink-700">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-300" />
                  {r}
                </li>
              ))}
              {!s.responsibilities?.length && <p className="text-xs text-ink-400">No responsibilities assigned.</p>}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Leave</CardTitle><CardDescription>{bal.remaining} days remaining</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-ink-50 px-2 py-1.5 text-center">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Annual</p>
                <p className="text-sm font-bold text-ink-900">{bal.annual}</p>
              </div>
              <div className="rounded-lg bg-ink-50 px-2 py-1.5 text-center">
                <p className="text-[10px] uppercase tracking-wide text-ink-400">Used</p>
                <p className="text-sm font-bold text-ink-900">{bal.used}</p>
              </div>
              <div className="rounded-lg bg-brand-50 px-2 py-1.5 text-center">
                <p className="text-[10px] uppercase tracking-wide text-brand-600">Remaining</p>
                <p className="text-sm font-bold text-brand-700">{bal.remaining}</p>
              </div>
            </div>
            {(data.leaveRequests ?? []).length === 0 && <p className="text-xs text-ink-400">No leave requests.</p>}
            {(data.leaveRequests ?? []).slice(-3).reverse().map((l: any) => (
              <div key={l.id} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2">
                <div>
                  <p className="text-xs font-bold text-ink-800">{l.type} · {l.days}d</p>
                  <p className="text-[11px] text-ink-400">{formatDate(l.startDate)} → {formatDate(l.endDate)}</p>
                </div>
                <Badge tone={LEAVE_TONE[l.status] ?? "neutral"}>{l.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle><span className="inline-flex items-center gap-1.5"><FileText className="h-4 w-4 text-brand-600" />Documents</span></CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(s.documents ?? []).map((d: any) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2">
                <span className="text-xs font-semibold text-ink-700">{d.name}</span>
                <span className="flex items-center gap-2">
                  <Badge tone={DOC_TONE[d.status] ?? "neutral"}>{d.status}</Badge>
                  {d.fileKey && (
                    <a
                      href={`/api/restaurant/staff/document?staffId=${s.id}&docId=${d.id}`}
                      target="_blank" rel="noreferrer"
                      className="text-xs font-bold text-brand-600 hover:underline"
                    >
                      View
                    </a>
                  )}
                </span>
              </div>
            ))}
            {!s.documents?.length && <p className="text-xs text-ink-400">No documents on file.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle><span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" />My access</span></CardTitle>
            <CardDescription>Admin-assigned permissions on this account</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {(data.permission ?? []).map((p: any) => {
              const custom = p.source === "custom";
              return (
                <div key={p.module} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-1.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold capitalize text-ink-700">
                    <KeyRound className="h-3 w-3 text-ink-300" />
                    {p.module}
                    {p.source === "role" && <span className="text-[10px] font-medium text-ink-400">via role</span>}
                    {custom && <Badge tone="brand">custom</Badge>}
                  </span>
                  <Badge tone={LEVEL_TONE[p.level] ?? "neutral"}>{LEVEL_LABEL[p.level] ?? p.level}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {(perf?.kpis?.length ?? 0) > 0 && (
          <Card>
            <CardHeader><CardTitle>My targets</CardTitle></CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              {perf.kpis.map((k: any) => (
                <div key={k.label} className="rounded-lg border border-ink-100 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-wide text-ink-400">{k.label}</p>
                  <p className="text-sm font-bold text-ink-900">
                    {k.value} <span className="text-[10px] font-medium text-ink-400">/ target {k.target}</span>
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}