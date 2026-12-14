"use client";

import * as React from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/table";
import { Badge, Skeleton, Progress } from "@/components/ui/misc";
import { OrderStatusBadge, PaymentBadge, ReservationStatusBadge } from "@/components/ui/status-badge";
import { formatNepaliRupees, formatNumber, timeAgo } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Role } from "@/lib/types";
import { ShoppingCart, Wallet as WalletIcon, Gem, Ticket, QrCode, Plus, CalendarClock, Star, LifeBuoy } from "lucide-react";
import { RatingStars, EmptyState } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/forms";

function refreshAll() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("foodailo:refresh"));
}

const NAV: NavItem[] = [
  { id: "orders", label: "My orders", icon: <ShoppingCart className="h-4 w-4" /> },
{ id: "bookings", label: "Bookings", icon: <CalendarClock className="h-4 w-4" /> },
      { id: "reviews", label: "Reviews", icon: <Star className="h-4 w-4" /> },
      { id: "support", label: "Support", icon: <LifeBuoy className="h-4 w-4" /> },
      { id: "wallet", label: "Wallet", icon: <WalletIcon className="h-4 w-4" /> },
  { id: "loyalty", label: "Loyalty", icon: <Gem className="h-4 w-4" /> },
  { id: "coupons", label: "Coupons", icon: <Ticket className="h-4 w-4" /> },
];

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [bump, setBump] = React.useState(0);
  React.useEffect(() => {
    const h = () => setBump((b) => b + 1);
    window.addEventListener("foodailo:refresh", h);
    return () => window.removeEventListener("foodailo:refresh", h);
  }, []);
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
  }, [path, key, bump]);
  return { data, loading };
}

export function CustomerDashboard({ role, params }: { role: Role; params: URLSearchParams }) {
  const [section, setSection] = React.useState("overview");
  const cid = params.get("customerId") ?? "u_cust1";
  return (
    <DashboardShell
      nav={NAV}
      section={section}
      onSection={setSection}
      role={role}
      header={
        <div>
          <h1 className="font-display text-lg font-bold text-ink-900">My Foodailo</h1>
          <p className="text-xs text-ink-400">Orders, wallet, loyalty and coupons</p>
        </div>
      }
    >
      {section === "overview" && <Overview cid={cid} />}
      {section === "orders" && <Orders cid={cid} />}
      {section === "bookings" && <Bookings cid={cid} />}
      {section === "reviews" && <MyReviews cid={cid} />}
      {section === "support" && <MyTickets cid={cid} />}
      {section === "wallet" && <Wallet cid={cid} />}
      {section === "loyalty" && <Loyalty cid={cid} />}
      {section === "coupons" && <Coupons />}
    </DashboardShell>
  );
}

function Overview({ cid }: { cid: string }) {
  const { data, loading } = useFetch<{ orders: any[]; active: any[]; totalSpent: number; points: number }>(`customer/stats?customerId=${cid}`, "cust-overview");
  if (loading || !data) return <Skeleton className="h-64 w-full" />;
  const totalDelivered = (data.orders ?? []).filter((o) => o.status === "DELIVERED").length;
  const qr = data.active?.length;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Total spent</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNepaliRupees(data.totalSpent ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">{formatNumber(totalDelivered)} delivered orders</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Active orders</p>
          <p className="mt-1 font-display text-2xl font-bold text-brand-600">{formatNumber(qr ?? 0)}</p>
          <p className="mt-1 text-xs text-ink-400">tracked in real time</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">Loyalty points</p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold text-ink-900"><Gem className="h-5 w-5 text-brand-600" />{formatNumber(data.points ?? 0)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-ink-500">All orders</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-900">{formatNumber((data.orders ?? []).length)}</p>
          <p className="mt-1 text-xs text-ink-400">across all restaurants</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Latest orders</CardTitle><CardDescription>Track delivery status any time</CardDescription></CardHeader>
          <CardContent className="p-0">
            {(data.orders ?? []).slice(0, 5).map((o: any) => (
              <Link
                key={o.id}
                href={`/track/${encodeURIComponent(o.id)}`}
                className="flex items-center justify-between border-b border-ink-50 px-5 py-3 transition-colors last:border-0 hover:bg-cream/60"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-brand-700">{o.id}</p>
                  <p className="truncate text-sm text-ink-700">
                    {o.restaurantName} · {o.items?.reduce((a: any, i: any) => a + i.qty, 0)}{" "}
                    {o.items?.reduce((a: any, i: any) => a + i.qty, 0) === 1 ? "item" : "items"}
                  </p>
                  <p className="text-xs text-ink-400">{timeAgo(o.placedAt)} · {formatNepaliRupees(o.total)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <OrderStatusBadge status={o.status} />
                  <span className="text-[11px] font-semibold text-brand-700">
                    {["DELIVERED", "CANCELLED", "FAILED", "REFUNDED"].includes(o.status) ? "View details" : "Track live"} →
                  </span>
                </div>
              </Link>
            ))}
            {!loading && !(data.orders ?? []).length && <p className="px-5 py-8 text-center text-sm text-ink-400">No orders yet — order some food from the marketplace.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>QR table ordering</CardTitle></CardHeader>
          <CardContent className="text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-dashed border-brand-300 bg-brand-50 text-brand-600"><QrCode className="h-10 w-10" /></span>
            <p className="mt-3 text-sm text-ink-600">Scan a restaurant QR to order at your table, takeaway or pickup — no app required.</p>
            <p className="mt-2 text-xs text-ink-400">Demo QR; production generates per-restaurant codes.</p>
            <Badge tone="brand" className="mt-3">In every restaurant</Badge>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Orders({ cid }: { cid: string }) {
  const { push } = useToast();
  const { data, loading } = useFetch<{ orders: any[] }>(`customer/orders?customerId=${cid}`, "cust-orders");
  const [open, setOpen] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const list = (data?.orders ?? []).slice(0, 40);

  const cancel = async (id: string) => {
    setBusy(id);
    try {
      const res = await apiFetch<{ order: any }>("orders/cancel", { method: "POST", body: JSON.stringify({ orderId: id, customerId: cid }) });
      push(`Order ${id} cancelled — ${res.order.paymentStatus === "REFUNDED" ? "refunded to your wallet" : "no charge was made"}.`);
      refreshAll();
    } catch (e) {
      push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Could not cancel the order.", "error");
    } finally {
      setBusy(null);
    }
  };

  const stepsFor = (o: any) => {
    if (o.orderType === "DINE_IN" || o.orderType === "TAKEAWAY") return ["CONFIRMED", "PREPARING", "READY"];
    return ["CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY", "DELIVERED"];
  };
  const reached = (o: any) => { const s = stepsFor(o); return s.includes(o.status) ? s.indexOf(o.status) : -1; };

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">My orders</h2>
          <p className="mt-0.5 text-xs text-ink-400">{list.length} orders · live tracking below</p>
        </div>
        <Button size="sm" variant="outline" onClick={refreshAll}>Refresh</Button>
      </div>
      <div className="space-y-3">
        {loading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        {!loading && !list.length && <EmptyState icon={<ShoppingCart className="h-8 w-8" />} title="No orders yet" description="Try the marketplace or scan a restaurant QR." />}
        {list.map((o: any) => {
          const expanded = open === o.id;
          const idx = reached(o);
          const steps = stepsFor(o);
          const active = o.status === "DELIVERED" || o.status === "CANCELLED" || o.status === "REFUNDED";
          return (
            <Card key={o.id} className="overflow-hidden">
              <button className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left" onClick={() => setOpen(expanded ? null : o.id)}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-700">{o.id}</span>
                    <OrderStatusBadge status={o.status} />
                    <PaymentBadge status={o.paymentStatus} />
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink-700">{o.restaurantName} · {o.items?.reduce((a: any, i: any) => a + i.qty, 0)} items · {timeAgo(o.placedAt)}</p>
                  <p className="text-xs text-ink-400">
                    {formatNepaliRupees(o.total)} · {o.orderType}
                    {o.riderName ? ` · rider ${o.riderName}` : ""}
                    {o.loyaltyPointsEarned ? ` · +${o.loyaltyPointsEarned} pts` : ""}
                    {o.loyaltyRedeemed ? ` · used ${o.loyaltyRedeemed} pts` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-ink-400">{expanded ? "▲" : "▼"}</span>
              </button>
              {expanded && (
                <div className="border-t border-ink-100 px-5 py-4">
                  <div className="space-y-2.5">
                    {steps.map((label, i) => (
                      <div key={label} className="flex items-center gap-3">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${idx >= i ? "bg-success text-white" : "bg-ink-100 text-ink-400"}`}>
                          {idx >= i ? "✓" : i + 1}
                        </span>
                        <span className={`text-sm ${idx >= i ? "font-semibold text-ink-900" : "text-ink-400"}`}>{label.replace(/_/g, " ")}</span>
                        {o.status === label && <OrderStatusBadge status={o.status} />}
                      </div>
                    ))}
                  </div>
                  {o.deliveryEta && o.status !== "DELIVERED" && o.status !== "CANCELLED" && (
                    <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
                      ETA {new Date(o.deliveryEta).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button href={`/track/${encodeURIComponent(o.id)}`} size="sm">
                      {active ? "View details" : "Track live"}
                    </Button>
                    {o.restaurantId && (
                      <Button href={`/order?restaurant=${encodeURIComponent(o.restaurantId)}`} size="sm" variant="outline">
                        Order again
                      </Button>
                    )}
                    {!active && (
                      <Button variant="ghost" size="sm" className="text-danger" disabled={busy === o.id} onClick={() => cancel(o.id)}>
                        {busy === o.id ? "Cancelling…" : "Cancel order"}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </>
  );
}

function Bookings({ cid }: { cid: string }) {
  const { data, loading } = useFetch<{ reservations: any[] }>(`customer/reservations?customerId=${cid}`, "cust-bookings");
  const list = data?.reservations ?? [];
  const upcoming = list.filter((r) => r.status === "REQUESTED" || r.status === "CONFIRMED");
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Table bookings</h2>
        <p className="mt-0.5 text-xs text-ink-400">{upcoming.length} upcoming · {list.length} total across restaurants</p>
      </div>
      <Card>
        <CardHeader><CardTitle>My reservations</CardTitle><CardDescription>Status updates from each restaurant</CardDescription></CardHeader>
        <CardContent className="space-y-2">
          {loading && <Skeleton className="h-40 w-full" />}
          {!loading && list.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">No bookings yet — reserve a table from any restaurant page.</p>}
          {!loading && list.map((r: any) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-ink-50 px-3 py-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-display text-sm font-bold text-brand-700">{r.time}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-900">{r.restaurantName}</p>
                <p className="truncate text-xs text-ink-400">
                  {new Date(`${r.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · {r.guests} guests
                  {r.tableNo ? ` · Table ${r.tableNo}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-ink-400">
                <span className="font-mono">{r.id}</span>
              </div>
              <ReservationStatusBadge status={r.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </>
  );
}

function MyReviews({ cid }: { cid: string }) {
  const { push } = useToast();
  const { data, loading } = useFetch<{ reviews: any[] }>(`customer/reviews?customerId=${cid}`, "cust-reviews");
  const { data: stats } = useFetch<{ orders: any[] }>(`customer/stats?customerId=${cid}`, "cust-rev-stats");
  const [orderId, setOrderId] = React.useState<string>("");
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const mine = data?.reviews ?? [];
  const reviewedIds = new Set(mine.map((r) => r.orderId));
  const eligible = (stats?.orders ?? []).filter((o) => o.status === "DELIVERED" && !reviewedIds.has(o.id));
  React.useEffect(() => {
    if (!orderId && eligible.length) setOrderId(eligible[0].id);
  }, [eligible]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = eligible.find((o) => o.id === orderId);

  const submit = async () => {
    if (!chosen || !comment.trim()) return;
    setBusy(true);
    try {
      await apiFetch("reviews", {
        method: "POST",
        body: JSON.stringify({ orderId: chosen.id, customerId: cid, customerName: "Demo Customer", rating, comment }),
      });
      push("Review published — the restaurant can now reply.");
      setComment("");
      setRating(5);
      refreshAll();
    } catch {
      push("Could not publish the review (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const avg = mine.length ? mine.reduce((a, r) => a + r.foodRating, 0) / mine.length : 0;
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">My reviews</h2>
        <p className="mt-0.5 text-xs text-ink-400">Rate delivered orders — restaurants reply publicly</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Rate a recent order</CardTitle><CardDescription>Pick a delivered order you haven't reviewed yet</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {loading ? <Skeleton className="h-32 w-full" /> : eligible.length === 0 ? (
              <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">
                All your delivered orders are reviewed — nice work.
              </p>
            ) : (
              <>
                <Select
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm outline-none focus:border-brand-400"
                >
                  {eligible.map((o: any) => (
                    <option key={o.id} value={o.id}>{o.id} · {o.restaurantName} · {o.total ? `Rs. ${o.total}` : ""}</option>
                  ))}
                </Select>
                <div className="flex items-center gap-1">
                  <p className="mr-2 text-sm font-medium text-ink-700">Your rating:</p>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => setRating(n)} className={`text-2xl transition ${n <= rating ? "text-amber-400" : "text-ink-200 hover:text-amber-300"}`}>★</button>
                  ))}
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder="How was the food, delivery and experience?"
                  className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                />
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-ink-400">POST <code className="font-mono">reviews</code> · appears live on the restaurant's Reviews tab</p>
                  <Button size="sm" disabled={busy || !comment.trim()} onClick={submit}>{busy ? "Publishing…" : "Publish review"}</Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Your reviews</CardTitle><CardDescription>{mine.length} published{avg ? ` · avg ${avg.toFixed(1)}★` : ""}</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {loading && <Skeleton className="h-32 w-full" />}
            {!loading && mine.length === 0 && <EmptyState title="Nothing yet" description="Reviews you leave show up here." />}
            {!loading && mine.slice(0, 6).map((r: any) => (
              <div key={r.id} className="rounded-xl border border-ink-50 px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <RatingStars value={r.foodRating} className="scale-90" />
                  <span className="text-[11px] text-ink-400">{timeAgo(r.at)}</span>
                </div>
                <p className="mt-1 text-sm text-ink-700">{r.comment}</p>
                {r.reply ? (
                  <div className="mt-2 rounded-lg bg-brand-50/70 px-2.5 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-brand-600">Restaurant replied</p>
                    <p className="text-xs text-ink-700">{r.reply.text}</p>
                  </div>
                ) : <p className="mt-1 text-[11px] text-ink-400">Awaiting restaurant reply…</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function MyTickets({ cid }: { cid: string }) {
  const { push } = useToast();
  const { data, loading } = useFetch<{ tickets: any[] }>(`customer/tickets?customerId=${cid}`, "cust-tickets");
  const [f, setF] = React.useState({ subject: "", category: "Order Support", description: "" });
  const [open, setOpen] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const create = async () => {
    if (!f.subject.trim() || !f.description.trim()) {
      push("Subject and description are required.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ ticket: { id: string } }>("tickets", {
        method: "POST",
        body: JSON.stringify({ customerId: cid, customerName: "Demo Customer", subject: f.subject, category: f.category, description: f.description }),
      });
      push(`Ticket ${res.ticket.id} opened — support will be in touch (demo).`);
      setF({ subject: "", category: "Order Support", description: "" });
      refreshAll();
    } catch {
      push("Could not open the ticket (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const sendMsg = async (t: any) => {
    if (!msg.trim()) return;
    setBusy(true);
    try {
      await apiFetch("tickets/reply", { method: "POST", body: JSON.stringify({ ticketId: t.id, text: msg }) });
      setMsg("");
      refreshAll();
    } catch {
      push("Could not send the message (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };

  const toneOf = (s: string) => (s === "RESOLVED" || s === "CLOSED" ? "success" : s === "WAITING" ? "warning" : "brand") as any;

  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Support tickets</h2>
        <p className="mt-0.5 text-xs text-ink-400">Open a ticket, follow up, and track the Foodailo team's replies</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>New ticket</CardTitle><CardDescription>We reply within a few hours, NPT</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            <input
              value={f.subject}
              onChange={(e) => setF({ ...f, subject: e.target.value })}
              placeholder="Subject — e.g. Refund for ORD-1022"
              className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm outline-none focus:border-brand-400"
            />
            <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 text-sm outline-none focus:border-brand-400">
              {["Order Support", "Payment & Refunds", "Account", "Delivery Issue", "Feedback"].map((c) => <option key={c}>{c}</option>)}
            </Select>
            <textarea
              value={f.description}
              onChange={(e) => setF({ ...f, description: e.target.value })}
              rows={4}
              placeholder="What happened? Include order ids where helpful."
              className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
            />
            <Button size="sm" className="w-full" disabled={busy} onClick={create}>{busy ? "Opening…" : "Open ticket"}</Button>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {loading && <Skeleton className="h-48 w-full" />}
          {!loading && (data?.tickets ?? []).length === 0 && (
            <Card><CardContent className="p-8"><EmptyState title="No tickets yet" description="Open a ticket on the left and track it here." /></CardContent></Card>
          )}
          {(data?.tickets ?? []).map((t: any) => (
            <Card key={t.id} className={open === t.id ? "ring-1 ring-brand-300" : ""}>
              <CardContent className="p-4">
                <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpen(open === t.id ? null : t.id)}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-brand-700">{t.id}</span>
                      <span className="truncate font-semibold text-ink-900">{t.subject}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-400">{t.category} · priority {t.priority} · updated {timeAgo(t.updatedAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge tone="neutral">{t.replies.length + 1} msgs</Badge>
                    <Badge tone={toneOf(t.status)}>{t.status}</Badge>
                  </div>
                </button>

                {open === t.id && (
                  <div className="mt-4 space-y-2 border-t border-ink-100 pt-3">
                    {(t.replies ?? []).map((r: any, i: number) => (
                      <div key={i} className={`rounded-xl px-3 py-2 ${r.author === "Foodailo team" ? "bg-brand-50/80" : "bg-cream/70"}`}>
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-bold text-ink-600">{r.author}</p>
                          <span className="text-[11px] text-ink-400">{timeAgo(r.at)}</span>
                        </div>
                        <p className="mt-0.5 text-sm text-ink-700">{r.text}</p>
                      </div>
                    ))}
                    {t.status === "CLOSED" ? (
                      <p className="text-center text-xs text-ink-400">This ticket is closed.</p>
                    ) : (
                      <div className="flex gap-2 pt-1">
                        <input
                          value={msg}
                          onChange={(e) => setMsg(e.target.value)}
                          placeholder={`Message ${t.status === "RESOLVED" ? "to reopen…" : "the team…"}`}
                          className="h-10 flex-1 rounded-xl border border-ink-200 px-3 text-sm outline-none focus:border-brand-400"
                        />
                        <Button size="sm" disabled={busy || !msg.trim()} onClick={() => sendMsg(t)}>Send</Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

function Wallet({ cid }: { cid: string }) {
  const { data, loading } = useFetch<{ wallet: any; transactions: any[] }>(`customer/wallet?customerId=${cid}`, "cust-wallet");
  const { push } = useToast();
  const [amount, setAmount] = React.useState(500);
  const [custom, setCustom] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const w = data?.wallet;
  const topUp = async () => {
    const amt = custom ? Number(custom) : amount;
    if (!Number.isFinite(amt) || amt < 50) {
      push("Enter at least Rs. 50.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ wallet: any }>("customer/wallet/topup", { method: "POST", body: JSON.stringify({ customerId: cid, amount: amt }) });
      push(`Topped up ${formatNepaliRupees(res.wallet.balance)} balance.`);
      refreshAll();
    } catch {
      push("Top-up failed (demo API).", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Wallet</h2>
        <p className="mt-0.5 text-xs text-ink-400">Balance, top-ups and cashback</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <Card className="bg-ink-900 p-6 text-white">
            <p className="text-sm text-ink-300">Balance</p>
            <p className="mt-1 font-display text-4xl font-bold">{formatNepaliRupees(w?.balance ?? 0)}</p>
            <p className="mt-1 text-xs text-ink-400">OTP/PIN protected · refunds credited here</p>
          </Card>
          <Card>
            <CardHeader><CardTitle>Top up wallet</CardTitle><CardDescription>Mock esewa / Khalti / bank transfer</CardDescription></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {[500, 1000, 2500, 5000, 10000, 20000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => { setAmount(v); setCustom(""); }}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${!custom && amount === v ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-600 hover:bg-ink-50"}`}
                  >
                    {formatNepaliRupees(v, { compact: true })}
                  </button>
                ))}
              </div>
              <input
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Custom amount (Rs.)"
                type="number"
                min={50}
                className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm outline-none focus:border-brand-400"
              />
              <button onClick={topUp} disabled={busy} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-sm font-bold text-white transition hover:bg-brand-500 disabled:opacity-40">
                <Plus className="h-4 w-4" /> {busy ? "Processing…" : `Top up ${formatNepaliRupees(custom ? Number(custom) || amount : amount, { compact: true })}`}
              </button>
              <p className="text-[11px] leading-relaxed text-ink-400">
                Demo: POST <code className="font-mono">customer/wallet/topup</code> credits the store wallet and records a TOPUP transaction.
              </p>
            </CardContent>
          </Card>
        </div>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Recent transactions</CardTitle><CardDescription>Deposits, cashback and spend</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            {(data?.transactions ?? []).slice(0, 10).map((t: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-ink-50 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-ink-700">{t.label ?? t.type ?? t.description}</p>
                  <p className="text-[11px] text-ink-400">{t.id ?? t.type} · {timeAgo(t.at)}</p>
                </div>
                <span className={`font-semibold ${t.type === "DEBIT" ? "text-ink-900" : "text-success"}`}>
                  {t.type === "DEBIT" ? "-" : "+"}{formatNepaliRupees(Math.abs(t.amount ?? 0))}
                </span>
              </div>
            ))}
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading && !(data?.transactions ?? []).length && <p className="text-sm text-ink-400">No transactions yet.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Loyalty({ cid }: { cid: string }) {
  const { data, loading } = useFetch<{ account: any; transactions: any[]; levels: any[]; rule: any }>(`customer/loyalty?customerId=${cid}`, "cust-loyalty");
  const a = data?.account;
  const levels = data?.levels ?? [];
  const rule = data?.rule ?? { perNpr: 10, redeemRate: 1, minRedeem: 100 };
  const minRedeem = rule.minRedeem ?? 100;
  const av = a?.points ?? 0;
  const next = levels.find((l) => (l.minPoints ?? 0) > av) ?? null;
  const prev = levels.filter((l) => (l.minPoints ?? 0) <= av).pop() ?? null;
  const txns = (data?.transactions ?? []).slice(0, 30);

  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">Loyalty</h2>
        <p className="mt-0.5 text-xs text-ink-400">
          Earn {rule.perNpr} points per {formatNepaliRupees(rule.perNpr)} spent · redeem {rule.redeemRate} pt = Rs. {rule.redeemRate} at checkout
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Your points</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <p className="font-display text-3xl font-bold text-brand-600">{formatNumber(av)}</p>
              <Badge tone="brand">{a?.levelName ?? "Member"}</Badge>
            </div>
            <p className="mt-1 text-xs text-ink-400">lifetime earned {formatNumber(a?.lifetimePoints ?? 0)}</p>
            {next ? (
              <>
                <Progress value={prev && next ? ((av - prev.minPoints) / (next.minPoints - prev.minPoints)) * 100 : av / Math.max(1, next.minPoints) * 100} className="mt-4" />
                <p className="mt-2 text-xs text-ink-400">Next tier <span className="font-semibold text-ink-700">{next.name}</span> at {formatNumber(next.minPoints)} pts — {next.benefit}.</p>
              </>
            ) : (
              <p className="mt-4 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">Top tier reached — enjoy your benefits!</p>
            )}
            <p className="mt-4 rounded-lg bg-cream/70 px-3 py-2 text-xs leading-relaxed text-ink-500">
              Points are added automatically when your order is <span className="font-semibold">DELIVERED</span>. At marketplace checkout, enter how many points to apply as a bill discount.
            </p>
            {loading && <Skeleton className="mt-4 h-16 w-full" />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Tiers & rewards</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {levels.map((l: any) => (
              <div key={l.id ?? l.name} className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${av >= (l.minPoints ?? 0) ? "border-brand-200 bg-brand-50/60" : "border-ink-50"}`}>
                <span className="font-semibold text-ink-900"><Gem className="mr-1.5 inline h-4 w-4 text-brand-500" />{l.name}</span>
                <span className="text-xs text-ink-400">{l.minPoints ?? 0} pts · {l.benefit}</span>
              </div>
            ))}
            {loading && <Skeleton className="h-32 w-full" />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Points ledger</CardTitle><CardDescription>Every earn and redeem on record</CardDescription></CardHeader>
          <CardContent className="max-h-80 space-y-2 overflow-y-auto">
            {txns.map((t: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-ink-50 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate text-ink-700">{t.label}</p>
                  <p className="text-[11px] text-ink-400">{timeAgo(t.at)} · {t.type ?? "EARN"}</p>
                </div>
                <span className={`font-semibold ${(t.points ?? 0) < 0 ? "text-ink-900" : "text-success"}`}>
                  {(t.points ?? 0) >= 0 ? "+" : ""}{formatNumber(t.points ?? 0)}
                </span>
              </div>
            ))}
            {loading && <Skeleton className="h-40 w-full" />}
            {!loading && !txns.length && <p className="text-sm text-ink-400">No point activity yet — place an order to start earning.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Coupons() {
  const { push } = useToast();
  const { data, loading } = useFetch<{ coupons: any[] }>("customer/coupons", "cust-coupons");
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      push(`${code} copied — apply it at checkout.`);
    } catch {
      push("Could not copy (demo browser).", "error");
    }
  };
  const fmt = (c: any) =>
    c.type === "PERCENT" ? `${c.value}% off${c.maxDiscount ? ` (up to ${formatNepaliRupees(c.maxDiscount)})` : ""}` :
    c.type === "FREE_DELIVERY" ? "Free delivery" :
    c.type === "FIXED" ? `${formatNepaliRupees(c.value)} off` : `${c.value} off`;
  return (
    <>
      <div className="mb-4">
        <h2 className="font-display text-xl font-bold text-ink-900">My coupons</h2>
        <p className="mt-0.5 text-xs text-ink-400">Copy a code and apply it when checking out in the marketplace</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {(data?.coupons ?? []).slice(0, 8).map((c: any) => (
          <Card key={c.id ?? c.code} className="p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-bold text-brand-700">{c.code}</p>
                <p className="mt-1 text-sm text-ink-700">{c.title ?? c.description}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => copy(c.code)}>Copy</Button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-400">
              <Badge tone="info">{fmt(c)}</Badge>
              <span>· min {formatNepaliRupees(c.minOrder ?? 0)}</span>
              <span>· {c.usedCount}/{c.usageLimit} used</span>
            </div>
          </Card>
        ))}
        {loading && <Skeleton className="h-40 w-full" />}
        {!loading && !(data?.coupons ?? []).length && <p className="rounded-xl border border-dashed border-ink-200 py-10 text-center text-sm text-ink-400">No coupons right now.</p>}
      </div>
    </>
  );
}