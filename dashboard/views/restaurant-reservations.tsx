"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/table";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { ReservationStatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { formatNumber } from "@/lib/utils";
import { CalendarClock, Users, Check, X, Armchair, Clock, Phone, PartyPopper } from "lucide-react";

interface Reservation {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  date: string;
  time: string;
  guests: number;
  tableNo: number | null;
  occasion: string | null;
  note: string | null;
  status: "REQUESTED" | "CONFIRMED" | "SEATED" | "COMPLETED" | "DECLINED" | "CANCELLED" | "NO_SHOW";
  createdAt: string;
}

interface ReservationData {
  reservations: Reservation[];
  stats: { today: number; coversToday: number; pending: number; seated: number; upcoming: number; confirmed: number };
}

function refreshAll() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("foodailo:refresh"));
}

function prettyDay(date: string) {
  const today = new Date();
  const t = today.toISOString().slice(0, 10);
  const tomorrow = new Date(today.getTime() + 86_400_000).toISOString().slice(0, 10);
  if (date === t) return "Today";
  if (date === tomorrow) return "Tomorrow";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function ReservationsSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<ReservationData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    let alive = true;
    setLoading(true);
    apiFetch<ReservationData>(`restaurant/reservations?restaurantId=${rid}`)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [rid]);

  React.useEffect(() => load(), [load]);
  React.useEffect(() => {
    const h = () => load();
    window.addEventListener("foodailo:refresh", h);
    return () => window.removeEventListener("foodailo:refresh", h);
  }, [load]);

  const act = async (reservation: Reservation, status: Reservation["status"]) => {
    setBusy(reservation.id);
    try {
      await apiFetch("restaurant/reservations/status", { method: "POST", body: JSON.stringify({ reservationId: reservation.id, status }) });
      push(`${reservation.customerName} · ${status.toLowerCase().replace(/_/g, " ")}`);
      refreshAll();
    } catch {
      push("Could not update the booking (demo API).", "error");
    } finally {
      setBusy(null);
    }
  };

  const reservations = data?.reservations ?? [];
  const today = new Date().toISOString().slice(0, 10);
  const pending = reservations.filter((r) => r.status === "REQUESTED");
  const todays = reservations.filter((r) => r.date === today && r.status !== "CANCELLED" && r.status !== "DECLINED");
  const upcoming = reservations.filter((r) => r.date > today && (r.status === "REQUESTED" || r.status === "CONFIRMED"));
  const history = reservations.filter((r) => r.date < today || ["COMPLETED", "DECLINED", "CANCELLED", "NO_SHOW"].includes(r.status));
  const s = data?.stats;

  const columns: Column<Reservation>[] = [
    {
      key: "guest",
      header: "Guest",
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink-900">{r.customerName}</p>
          <p className="flex items-center gap-1 text-xs text-ink-400"><Phone className="h-3 w-3" /> {r.customerPhone}</p>
        </div>
      ),
    },
    {
      key: "when",
      header: "When",
      cell: (r) => (
        <div>
          <p className="text-sm font-medium text-ink-800">{prettyDay(r.date)} · {r.time}</p>
          <p className="text-xs text-ink-400">{new Date(`${r.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short" })}</p>
        </div>
      ),
    },
    { key: "guests", header: "Party", cell: (r) => <span className="inline-flex items-center gap-1 font-semibold text-ink-700"><Users className="h-3.5 w-3.5" /> {r.guests}</span>, hideBelow: "sm" },
    { key: "table", header: "Table", cell: (r) => (r.tableNo ? <Badge tone="brand">T{r.tableNo}</Badge> : <span className="text-xs text-ink-400">—</span>), hideBelow: "md" },
    {
      key: "occasion",
      header: "Occasion",
      cell: (r) => (r.occasion ? <span className="inline-flex items-center gap-1 text-xs text-ink-600"><PartyPopper className="h-3.5 w-3.5 text-brand-500" /> {r.occasion}</span> : <span className="text-xs text-ink-300">—</span>),
      hideBelow: "lg",
    },
    { key: "status", header: "Status", cell: (r) => <ReservationStatusBadge status={r.status} /> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      cell: (r) => <RowActions reservation={r} busy={busy === r.id} onAct={act} />,
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Reservations</h2>
          <p className="mt-0.5 text-xs text-ink-400">Table bookings, covers and the waitlist for this branch</p>
        </div>
        {pending.length > 0 && <Badge tone="warning">{pending.length} awaiting confirmation</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Bookings today</p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-ink-900"><CalendarClock className="h-5 w-5 text-brand-600" />{loading ? "—" : formatNumber(s?.today ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">{s?.seated ?? 0} seated now</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Covers today</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{loading ? "—" : formatNumber(s?.coversToday ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">guests expected</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Pending requests</p>
          <p className={`mt-1 font-display text-2xl font-bold ${(s?.pending ?? 0) > 0 ? "text-brand-600" : "text-ink-900"}`}>{loading ? "—" : formatNumber(s?.pending ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">need a table decision</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Upcoming</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{loading ? "—" : formatNumber(s?.upcoming ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">{s?.confirmed ?? 0} confirmed</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Today&apos;s service</CardTitle><CardDescription>Confirm arrivals, seat guests and close tables</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading && todays.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">No bookings scheduled today.</p>}
            {!loading && todays.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ink-50 px-3 py-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-display text-sm font-bold text-brand-700">{r.time}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-900">{r.customerName} <span className="font-normal text-ink-400">· {r.guests} guests</span></p>
                  <p className="truncate text-xs text-ink-400">
                    {r.occasion ? `${r.occasion} · ` : ""}{r.tableNo ? `Table ${r.tableNo}` : "No table assigned"}
                  </p>
                </div>
                <ReservationStatusBadge status={r.status} />
                <RowActions reservation={r} busy={busy === r.id} onAct={act} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Pending requests</CardTitle><CardDescription>Approve or release the table</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {loading && <Skeleton className="h-32 w-full" />}
            {!loading && pending.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 py-8 text-center text-sm text-ink-400">You&apos;re all caught up.</p>}
            {!loading && pending.map((r) => (
              <div key={r.id} className="rounded-xl border border-amber-100 bg-amber-50/50 px-3 py-2.5">
                <p className="text-sm font-semibold text-ink-900">{r.customerName}</p>
                <p className="mt-0.5 text-xs text-ink-500"><Clock className="mr-1 inline h-3 w-3" />{prettyDay(r.date)} · {r.time} · {r.guests} guests</p>
                {r.note && <p className="mt-1 text-xs italic text-ink-400">“{r.note}”</p>}
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="success" disabled={busy === r.id} onClick={() => act(r, "CONFIRMED")}><Check className="h-3.5 w-3.5" /> Confirm</Button>
                  <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => act(r, "DECLINED")}><X className="h-3.5 w-3.5" /> Decline</Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader><CardTitle>All bookings</CardTitle><CardDescription>{upcoming.length} upcoming · {history.length} in history</CardDescription></CardHeader>
        <CardContent className="p-0">
          <DataTable columns={columns} rows={reservations} loading={loading} empty="No reservations yet." />
        </CardContent>
      </Card>
    </>
  );
}

function RowActions({
  reservation,
  busy,
  onAct,
}: {
  reservation: Reservation;
  busy: boolean;
  onAct: (r: Reservation, status: Reservation["status"]) => void;
}) {
  const r = reservation;
  if (r.status === "REQUESTED") {
    return (
      <div className="flex justify-end gap-1.5">
        <Button size="sm" variant="success" disabled={busy} onClick={() => onAct(r, "CONFIRMED")}><Check className="h-3.5 w-3.5" /> Confirm</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAct(r, "DECLINED")}><X className="h-3.5 w-3.5" /></Button>
      </div>
    );
  }
  if (r.status === "CONFIRMED") {
    return (
      <div className="flex justify-end gap-1.5">
        <Button size="sm" variant="primary" disabled={busy} onClick={() => onAct(r, "SEATED")}><Armchair className="h-3.5 w-3.5" /> Seat</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAct(r, "NO_SHOW")}>No-show</Button>
      </div>
    );
  }
  if (r.status === "SEATED") {
    return <Button size="sm" variant="outline" disabled={busy} onClick={() => onAct(r, "COMPLETED")}>Complete</Button>;
  }
  return <span className="text-xs text-ink-300">Closed</span>;
}
