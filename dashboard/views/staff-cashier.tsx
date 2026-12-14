"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { OrderStatusBadge, PaymentBadge } from "@/components/ui/status-badge";
import { TableManagementSection } from "@/components/dashboard/views/restaurant-tables";
import { ReservationsSection } from "@/components/dashboard/views/restaurant-reservations";
import { Customers } from "@/components/dashboard/views/restaurant";
import { buildReportPdf, downloadPdf } from "@/lib/pdf";
import { cn, formatNepaliRupees, timeAgo } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/lib/types";
import {
  ArrowLeft, Banknote, BarChart3, BellRing, CalendarClock, Check, CheckCircle2,
  ChevronRight, ClipboardList, Clock, Copy, CreditCard, Download, LayoutGrid,
  Minus, Plus, Printer, QrCode, Receipt, RefreshCw, Search, Share2, ShoppingCart,
  Smartphone, Split, StickyNote, Trash2, Users, Utensils, Wallet, X, AlertTriangle,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type CashierSection =
  | "overview" | "pos" | "orders" | "split" | "pickup" | "tables"
  | "reservations" | "menu" | "customers" | "shift" | "report";

interface PaymentPartnerLite {
  id: string;
  name: string;
  phone?: string | null;
  amount: number;
  itemIndexes: number[];
  paid: boolean;
  paidAt?: string | null;
  method?: string | null;
}

interface OrderSplitLite {
  mode: "equal" | "items";
  createdAt: string;
  createdBy?: string | null;
  parts: PaymentPartnerLite[];
  note?: string | null;
}

interface OrderLite {
  id: string;
  customerName: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  total: number;
  itemSubtotal: number;
  discount: number;
  tax?: number;
  serviceFee?: number;
  deliveryFee?: number;
  orderType: string;
  tableNo: number | null;
  placedAt: string;
  note?: string | null;
  split?: OrderSplitLite | null;
  items: { itemId: string; name: string; qty: number; unitPrice: number; lineTotal: number; variation?: string | null; addons?: string[] }[];
  events?: { id: string; at: string; from: string; to: string; note?: string }[];
}

interface MenuItemLite {
  id: string;
  name: string;
  basePrice: number;
  emoji?: string;
  available?: boolean;
  categoryId?: string;
  isVeg?: boolean;
  description?: string;
  image?: string | null;
}

interface CategoryLite { id: string; name: string }

interface CustomerLite {
  id: string;
  name: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: number;
}

interface ReservationStats {
  today: number;
  coversToday: number;
  pending: number;
  seated: number;
  upcoming: number;
  confirmed: number;
}

interface AttendanceState {
  staff?: { id: string; name: string; phone: string; position: string; shift: string };
  today?: {
    clockedInAt?: string | null;
    clockedOutAt?: string | null;
    status?: string;
    hours?: number;
    checkedIn?: string;
    checkedOut?: string;
    note?: string;
  } | null;
  active?: { startedAt: string; startTime: string } | null;
  shiftStart?: string;
  dutyStart?: string;
  policy?: { dutyStart?: string; graceMinutes?: number };
}

/** On duty = API says a shift is active, or today's record has a check-in without a check-out. */
function onDuty(a: AttendanceState | null | undefined) {
  if (a?.active) return true;
  const t = a?.today;
  return !!t && !!t.checkedIn && !t.checkedOut;
}

/** Clocked out today already (shift finished). */
function shiftFinished(a: AttendanceState | null | undefined) {
  const t = a?.today;
  return !!t && !!t.checkedOut;
}

function shiftStartedAt(a: AttendanceState | null | undefined) {
  return a?.active?.startTime ?? a?.today?.clockedInAt?.slice(11, 16) ?? a?.today?.checkedIn ?? null;
}

interface Quote {
  itemSubtotal: number;
  deliveryFee: number;
  serviceFee: number;
  tax: number;
  discount: number;
  couponDiscount?: number;
  manualDiscount?: number;
  total: number;
  coupon: { code: string; title: string } | null;
}

interface CashierStats {
  sales: number;
  orders: number;
  paidCount: number;
  unpaidCount: number;
  unpaidAmount: number;
  openCount: number;
  readyCount: number;
  avgTicket: number;
  cashSales: number;
  cardSales: number;
  walletSales: number;
  otherSales: number;
}

interface Ctx {
  rid: string;
  data: any;
  today: string;
  orders: OrderLite[];
  todayOrders: OrderLite[];
  stats: CashierStats;
  menu: MenuItemLite[];
  categories: CategoryLite[];
  customers: CustomerLite[];
  reservationStats: ReservationStats;
  attendance: AttendanceState | null;
  loading: boolean;
  busy: string | null;
  reload: () => void;
  setSection: (s: CashierSection) => void;
  openPay: (o: OrderLite) => void;
  openSplit: (o: OrderLite) => void;
  print: (o: OrderLite, text?: string) => void;
  act: (id: string, status: string) => void;
  push: (message: string, type?: "success" | "error") => void;
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const OPEN_STATUSES = new Set(["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"]);
const UNPAID_STATUSES = new Set(["PENDING", "AUTHORIZED"]);
const PAY_METHODS = [
  { key: "CASH", label: "Cash", hint: "Drawer", icon: Banknote },
  { key: "CARD", label: "Card", hint: "POS terminal", icon: CreditCard },
  { key: "QR", label: "QR / Wallet", hint: "Scan & pay", icon: QrCode },
  { key: "KHALTI", label: "Khalti", hint: "Wallet", icon: Smartphone },
  { key: "ESEWA", label: "eSewa", hint: "Wallet", icon: Smartphone },
  { key: "FONEPAY", label: "Fonepay", hint: "Bank QR", icon: Smartphone },
] as const;

const isCash = (method: string) => /cash/i.test(method);
const isWallet = (method: string) => /wallet|khalti|esewa|fonepay/i.test(method);
const isCard = (method: string) => /card|visa|master/i.test(method);
const isUnpaid = (o: OrderLite) => UNPAID_STATUSES.has(o.paymentStatus);
const isOpen = (o: OrderLite) => OPEN_STATUSES.has(o.status);

function itemSummary(o: OrderLite, max = 3) {
  return o.items.slice(0, max).map((i) => `${i.name} ×${i.qty}`).join(", ") + (o.items.length > max ? "…" : "");
}

function orderRef(o: OrderLite) {
  return `#${o.id.replace("ORD-", "FD")}`;
}

function typeLabel(o: OrderLite) {
  if (o.orderType === "DINE_IN") return o.tableNo ? `Dine-in · T${o.tableNo}` : "Dine-in";
  if (o.orderType === "TAKEAWAY") return "Takeaway";
  if (o.orderType === "DELIVERY") return "Delivery";
  if (o.orderType === "CORPORATE") return "Corporate";
  return o.orderType;
}

function receiptText(o: OrderLite, restaurantName: string) {
  const lines = [
    restaurantName,
    `Receipt ${orderRef(o)} · ${new Date(o.placedAt).toLocaleString("en-GB")}`,
    `${typeLabel(o)} · ${o.customerName}${o.customerPhone ? ` · ${o.customerPhone}` : ""}`,
    "",
    ...o.items.map((i) => `${i.name} ×${i.qty}  ${formatNepaliRupees(i.lineTotal)}`),
    "",
    `Subtotal  ${formatNepaliRupees(o.itemSubtotal)}`,
    o.discount ? `Discount  -${formatNepaliRupees(o.discount)}` : "",
    o.tax ? `Tax  ${formatNepaliRupees(o.tax)}` : "",
    o.serviceFee ? `Service  ${formatNepaliRupees(o.serviceFee)}` : "",
    o.deliveryFee ? `Delivery  ${formatNepaliRupees(o.deliveryFee)}` : "",
    `TOTAL  ${formatNepaliRupees(o.total)}`,
    `Payment  ${o.paymentMethod} · ${o.paymentStatus}`,
    ...(o.split ? [
      "",
      `Split (${o.split.mode === "equal" ? "equal shares" : "by food item"})`,
      ...o.split.parts.map((p) => `${p.name}  ${formatNepaliRupees(p.amount)}  ${p.paid ? `PAID${p.method ? ` (${p.method})` : ""}` : "PENDING"}`),
    ] : []),
    o.note ? `Note: ${o.note}` : "",
    "",
    "Thank you — powered by Foodailo",
  ];
  return lines.filter((l) => l !== "").join("\n");
}

/** Plain-text receipt used by the print view (printed via the browser's own dialog). */
function printText(o: OrderLite, restaurantName: string) {
  return receiptText(o, restaurantName);
}

function StatCard({ label, value, hint, icon, warn }: { label: string; value: string; hint?: string; icon: React.ReactNode; warn?: boolean }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-card", warn ? "border-amber-200" : "border-ink-100")}>
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", warn ? "bg-amber-50 text-amber-600" : "bg-brand-50 text-brand-600")}>{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-ink-400">{label}</p>
        <p className={cn("text-lg font-bold", warn ? "text-amber-700" : "text-ink-900")}>{value}</p>
        {hint && <p className="mt-0.5 truncate text-[11px] text-ink-400">{hint}</p>}
      </div>
    </div>
  );
}

function SectionHead({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="font-display text-lg font-bold text-ink-900">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-ink-400">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-ink-200 bg-ink-50/40 px-4 py-10 text-center text-sm text-ink-500">{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Parent workspace                                                    */
/* ------------------------------------------------------------------ */

const MODULES: { id: CashierSection; label: string; icon: React.ReactNode }[] = [
  { id: "overview", label: "Overview", icon: <LayoutGrid className="h-4 w-4" /> },
  { id: "pos", label: "New sale (POS)", icon: <ShoppingCart className="h-4 w-4" /> },
  { id: "orders", label: "Live orders", icon: <ClipboardList className="h-4 w-4" /> },
  { id: "split", label: "Split bill", icon: <Split className="h-4 w-4" /> },
  { id: "pickup", label: "Pickup / handoff", icon: <Receipt className="h-4 w-4" /> },
  { id: "tables", label: "Floor & tables", icon: <Utensils className="h-4 w-4" /> },
  { id: "reservations", label: "Reservations", icon: <CalendarClock className="h-4 w-4" /> },
  { id: "menu", label: "Menu availability", icon: <CheckCircle2 className="h-4 w-4" /> },
  { id: "customers", label: "Customers", icon: <Users className="h-4 w-4" /> },
  { id: "shift", label: "Shift & cash", icon: <Wallet className="h-4 w-4" /> },
  { id: "report", label: "Daily report", icon: <BarChart3 className="h-4 w-4" /> },
];

const SECTION_LABEL: Record<CashierSection, string> = {
  overview: "Cashier overview",
  pos: "New counter sale",
  orders: "Live orders & payments",
  split: "Split bill · payment partners",
  pickup: "Pickup / handoff",
  tables: "Floor & tables",
  reservations: "Reservations",
  menu: "Menu availability",
  customers: "Customers",
  shift: "Shift & cash drawer",
  report: "Daily cashier report",
};

export function CashierDashboardView({ data, redirect }: { data: any; redirect: (section: string) => void }) {
  const { push } = useToast();
  const rid: string = data?.restaurant?.id ?? "";
  const [section, setSection] = React.useState<CashierSection>("overview");
  const [orders, setOrders] = React.useState<OrderLite[]>([]);
  const [menu, setMenu] = React.useState<MenuItemLite[]>([]);
  const [categories, setCategories] = React.useState<CategoryLite[]>([]);
  const [customers, setCustomers] = React.useState<CustomerLite[]>([]);
  const [reservationStats, setReservationStats] = React.useState<ReservationStats>({ today: 0, coversToday: 0, pending: 0, seated: 0, upcoming: 0, confirmed: 0 });
  const [attendance, setAttendance] = React.useState<AttendanceState | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [payOrder, setPayOrder] = React.useState<OrderLite | null>(null);
  const [splitTarget, setSplitTarget] = React.useState<OrderLite | null>(null);
  const [printJob, setPrintJob] = React.useState<{ text: string } | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  React.useEffect(() => {
    if (!printJob) return;
    let alive = true;
    const frame = window.requestAnimationFrame(() => {
      if (!alive) return;
      try { window.print(); } catch { /* printing unavailable */ }
    });
    const clear = () => setPrintJob(null);
    window.addEventListener("afterprint", clear);
    return () => {
      alive = false;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("afterprint", clear);
    };
  }, [printJob]);

  const load = React.useCallback(async () => {
    if (!rid) { setLoading(false); return; }
    const [ord, men, cus, res, att] = await Promise.allSettled([
      apiFetch<{ orders: OrderLite[] }>(`restaurant/orders?restaurantId=${rid}`),
      apiFetch<{ menu: MenuItemLite[]; categories: CategoryLite[] }>(`restaurant/menu?restaurantId=${rid}`),
      apiFetch<{ customers: CustomerLite[] }>(`restaurant/customers?restaurantId=${rid}`),
      apiFetch<{ stats: ReservationStats }>(`restaurant/reservations?restaurantId=${rid}`),
      apiFetch<AttendanceState>(`attend/state?restaurantId=${rid}`),
    ]);
    if (ord.status === "fulfilled") setOrders(ord.value.orders ?? []);
    if (men.status === "fulfilled") { setMenu(men.value.menu ?? []); setCategories(men.value.categories ?? []); }
    if (cus.status === "fulfilled") setCustomers(cus.value.customers ?? []);
    if (res.status === "fulfilled" && res.value.stats) setReservationStats(res.value.stats);
    if (att.status === "fulfilled") setAttendance(att.value);
    setLoading(false);
  }, [rid]);

  React.useEffect(() => { void load(); }, [load]);
  React.useEffect(() => {
    const h = () => { void load(); };
    window.addEventListener("foodailo:refresh", h);
    return () => window.removeEventListener("foodailo:refresh", h);
  }, [load]);

  // Keep the counter live — new orders and payments appear without a manual refresh.
  React.useEffect(() => {
    const id = window.setInterval(() => { void load(); }, 30_000);
    return () => window.clearInterval(id);
  }, [load]);

  const refresh = async () => {
    setRefreshing(true);
    try { await load(); push("Cashier data refreshed."); }
    finally { setRefreshing(false); }
  };

  const todayOrders = React.useMemo(() => orders.filter((o) => o.placedAt.startsWith(today)), [orders, today]);

  const stats = React.useMemo<CashierStats>(() => {
    const usable = todayOrders.filter((o) => o.status !== "CANCELLED" && o.status !== "FAILED");
    const paid = usable.filter((o) => o.paymentStatus === "PAID");
    const unpaid = todayOrders.filter((o) => isUnpaid(o) && o.status !== "CANCELLED" && o.status !== "FAILED");
    const sales = paid.reduce((a, o) => a + o.total, 0);
    const cashSales = paid.filter((o) => isCash(o.paymentMethod)).reduce((a, o) => a + o.total, 0);
    const cardSales = paid.filter((o) => isCard(o.paymentMethod)).reduce((a, o) => a + o.total, 0);
    const walletSales = paid.filter((o) => isWallet(o.paymentMethod)).reduce((a, o) => a + o.total, 0);
    return {
      sales,
      orders: todayOrders.length,
      paidCount: paid.length,
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((a, o) => a + o.total, 0),
      openCount: todayOrders.filter(isOpen).length,
      readyCount: todayOrders.filter((o) => o.status === "READY").length,
      avgTicket: paid.length ? Math.round(sales / paid.length) : 0,
      cashSales,
      cardSales,
      walletSales,
      otherSales: Math.max(0, sales - cashSales - cardSales - walletSales),
    };
  }, [todayOrders]);

  const act = async (id: string, status: string) => {
    if (status === "CANCELLED" && !window.confirm("Cancel this order? This cannot be undone.")) return;
    setBusy(id);
    try {
      await apiFetch("restaurant/orders/status", { method: "POST", body: JSON.stringify({ orderId: id, status }) });
      push(`Order #${id.replace("ORD-", "FD")} moved to ${status.replace(/_/g, " ").toLowerCase()}.`);
      await load();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update the order.", "error");
    } finally {
      setBusy(null);
    }
  };

  const ctx: Ctx = {
    rid, data, today, orders, todayOrders, stats, menu, categories, customers,
    reservationStats, attendance, loading, busy, reload: () => { void load(); },
    setSection, openPay: setPayOrder,
    openSplit: (o) => { setPayOrder(null); setSplitTarget(o); setSection("split"); },
    print: (o, text) => setPrintJob({ text: text ?? printText(o, data?.restaurant?.name ?? "Foodailo") }),
    act, push,
  };

  return (
    <div className="space-y-5">
      {printJob && (
        <div className="cashier-print" aria-hidden="true">
          <pre className="whitespace-pre-wrap font-mono text-xs text-black">{printJob.text}</pre>
        </div>
      )}
      <style jsx global>{`
        .cashier-print { display: none; }
        @media print {
          body * { visibility: hidden !important; }
          .cashier-print, .cashier-print * { visibility: visible !important; }
          .cashier-print { display: block !important; position: absolute; left: 0; top: 0; width: 80mm; padding: 6mm; background: #fff; }
          @page { margin: 0; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {section !== "overview" && (
            <button onClick={() => setSection("overview")} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50">
              <ArrowLeft className="h-3.5 w-3.5" /> Overview
            </button>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Cashier workspace</p>
            <h2 className="font-display text-lg font-bold text-ink-900">{SECTION_LABEL[section]}</h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setSection("pos")} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-ink-800">
            <Plus className="h-3.5 w-3.5" /> New sale
          </button>
          {rid && (
            <a href={`/attend?restaurantId=${rid}`} className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100">
              <QrCode className="h-3.5 w-3.5" /> Clock in / out
            </a>
          )}
          <button onClick={refresh} disabled={refreshing} title="Auto-refreshes every 30 seconds" className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50 disabled:opacity-50">
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} /> Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {MODULES.map((n) => (
          <button key={n.id} onClick={() => setSection(n.id)}
            className={cn("inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition",
              section === n.id ? "bg-ink-900 text-white" : "border border-ink-200 bg-white text-ink-600 hover:bg-ink-50 hover:text-ink-900")}>
            {n.icon} {n.label}
          </button>
        ))}
      </div>

      {loading && !orders.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {section === "overview" && <OverviewView ctx={ctx} redirect={redirect} />}
          {section === "pos" && <PosView ctx={ctx} />}
          {section === "orders" && <OrdersView ctx={ctx} />}
          {section === "split" && <SplitView ctx={ctx} target={splitTarget} />}
          {section === "pickup" && <PickupView ctx={ctx} />}
          {section === "tables" && <TableManagementSection rid={rid} />}
          {section === "reservations" && <ReservationsSection rid={rid} />}
          {section === "menu" && <MenuView ctx={ctx} />}
          {section === "customers" && <Customers rid={rid} />}
          {section === "shift" && <ShiftView ctx={ctx} />}
          {section === "report" && <ReportView ctx={ctx} />}
        </>
      )}

      <PaymentModal
        order={payOrder}
        rid={rid}
        onClose={() => setPayOrder(null)}
        onDone={() => { setPayOrder(null); void load(); }}
        onSplit={() => { if (payOrder) ctx.openSplit(payOrder); }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

function OverviewView({ ctx, redirect }: { ctx: Ctx; redirect: (section: string) => void }) {
  const { stats, todayOrders, reservationStats, attendance, menu, setSection, openPay, openSplit, act } = ctx;
  const unpaid = todayOrders.filter((o) => isUnpaid(o) && o.status !== "CANCELLED");
  const ready = todayOrders.filter((o) => o.status === "READY");
  const outOfStock = menu.filter((m) => m.available === false);

  const [manual, setManual] = React.useState<Record<string, boolean>>(() => {
    try { return JSON.parse(window.localStorage.getItem(`foodailo:cashier:checklist:${ctx.rid}:${ctx.today}`) ?? "{}") as Record<string, boolean>; }
    catch { return {}; }
  });
  const toggle = (id: string) => setManual((m) => {
    const next = { ...m, [id]: !m[id] };
    try { window.localStorage.setItem(`foodailo:cashier:checklist:${ctx.rid}:${ctx.today}`, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });

  const clockedIn = onDuty(attendance);
  const done = shiftFinished(attendance);
  const checklist = [
    { id: "shift", label: "Clock in for your shift", note: clockedIn ? `On duty since ${shiftStartedAt(attendance) ?? "earlier"}` : done ? `Shift finished at ${attendance?.today?.checkedOut}` : "Scan the attendance QR or use Shift & cash", done: clockedIn || done, auto: true },
    { id: "unpaid", label: "Collect all unpaid bills", note: stats.unpaidCount ? `${stats.unpaidCount} bill(s) · ${formatNepaliRupees(stats.unpaidAmount)} pending` : "Every bill is settled", done: stats.unpaidCount === 0, auto: true },
    { id: "handoff", label: "Hand over ready orders", note: stats.readyCount ? `${stats.readyCount} order(s) waiting at the counter` : "No orders waiting", done: stats.readyCount === 0, auto: true },
    { id: "drawer", label: "Reconcile the cash drawer", note: "Count cash and send the handover", done: !!manual.drawer, auto: false },
    { id: "report", label: "Share the daily cashier report", note: "Send it to the owner before closing", done: !!manual.report, auto: false },
  ];
  const doneCount = checklist.filter((c) => c.done).length;

  const cards: { label: string; value: string; hint?: string; icon: React.ReactNode; warn?: boolean }[] = [
    { label: "Collected today", value: formatNepaliRupees(stats.sales, { compact: true }), hint: `${stats.paidCount} paid bill(s)`, icon: <Wallet className="h-5 w-5" /> },
    { label: "Orders today", value: String(stats.orders), hint: `${stats.openCount} still open`, icon: <ShoppingCart className="h-5 w-5" /> },
    { label: "Unpaid bills", value: formatNepaliRupees(stats.unpaidAmount, { compact: true }), hint: `${stats.unpaidCount} to collect`, icon: <BellRing className="h-5 w-5" />, warn: stats.unpaidCount > 0 },
    { label: "Ready at counter", value: String(stats.readyCount), hint: "Hand over or collect", icon: <Receipt className="h-5 w-5" />, warn: stats.readyCount > 0 },
    { label: "Reservations today", value: String(reservationStats.today), hint: `${reservationStats.coversToday} covers · ${reservationStats.pending} request(s)`, icon: <CalendarClock className="h-5 w-5" /> },
    { label: "Average ticket", value: formatNepaliRupees(stats.avgTicket), hint: "Paid orders only", icon: <BarChart3 className="h-5 w-5" /> },
  ];

  const quick: { id: CashierSection; emoji: string; label: string; desc: string }[] = [
    { id: "pos", emoji: "🛒", label: "New sale", desc: "Take a counter order" },
    { id: "orders", emoji: "🧾", label: "Live orders", desc: "Confirm, collect, settle" },
    { id: "split", emoji: "👥", label: "Split bill", desc: "Pay by friends or food" },
    { id: "pickup", emoji: "🛍️", label: "Pickup / handoff", desc: "Ready order counter" },
    { id: "tables", emoji: "🍽️", label: "Floor & tables", desc: "Seat guests, add tables" },
    { id: "reservations", emoji: "📅", label: "Reservations", desc: "Seat, confirm, waitlist" },
    { id: "menu", emoji: "✅", label: "Menu availability", desc: "Mark items sold out" },
    { id: "shift", emoji: "💰", label: "Shift & cash", desc: "Clock, drawer, handover" },
    { id: "report", emoji: "📊", label: "Daily report", desc: "Share with the owner" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => <StatCard key={c.label} {...c} />)}
      </div>

      <section>
        <SectionHead title="Quick actions" sub="Everything the counter needs, one tap away"
          right={<span className="text-xs text-ink-400">{doneCount}/{checklist.length} shift tasks done</span>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map((q) => (
            <button key={q.id} onClick={() => setSection(q.id)}
              className="group flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-4 text-left shadow-card transition hover:border-brand-300 hover:bg-brand-50/40">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-lg">{q.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-ink-900">{q.label}</span>
                <span className="block truncate text-[11px] text-ink-400">{q.desc}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-300 group-hover:text-brand-500" />
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4.5 w-4.5 text-amber-500" /> Needs attention</CardTitle>
            <CardDescription>Unpaid bills and orders waiting at the counter</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {unpaid.slice(0, 4).map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink-900">{orderRef(o)} · {o.customerName}</p>
                  <p className="text-[11px] text-ink-500">{typeLabel(o)} · {formatNepaliRupees(o.total)} unpaid</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => openSplit(o)} className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100"><Split className="h-3 w-3" /> {o.split ? "Partner shares" : "Split"}</button>
                  {!o.split && <button onClick={() => openPay(o)} className="rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-ink-800">Collect</button>}
                </div>
              </div>
            ))}
            {ready.slice(0, 4).map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink-900">{orderRef(o)} · {o.customerName}</p>
                  <p className="text-[11px] text-ink-500">{typeLabel(o)} · ready for handoff</p>
                </div>
                <button disabled={ctx.busy === o.id} onClick={() => act(o.id, "DELIVERED")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50">Handed over</button>
              </div>
            ))}
            {reservationStats.pending > 0 && (
              <button onClick={() => setSection("reservations")} className="flex w-full items-center justify-between gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2 text-left hover:bg-ink-50">
                <span className="text-sm font-semibold text-ink-800">{reservationStats.pending} reservation request(s) waiting</span>
                <ChevronRight className="h-4 w-4 text-brand-500" />
              </button>
            )}
            {outOfStock.length > 0 && (
              <button onClick={() => setSection("menu")} className="flex w-full items-center justify-between gap-2 rounded-xl border border-ink-200 bg-white px-3 py-2 text-left hover:bg-ink-50">
                <span className="text-sm font-semibold text-ink-800">{outOfStock.length} menu item(s) marked sold out</span>
                <ChevronRight className="h-4 w-4 text-brand-500" />
              </button>
            )}
            {unpaid.length === 0 && ready.length === 0 && reservationStats.pending === 0 && outOfStock.length === 0 && (
              <Empty>Nothing needs attention — the counter is clean. 🎉</Empty>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" /> Shift checklist</CardTitle>
            <CardDescription>{doneCount} of {checklist.length} complete</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1.5">
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
            </div>
            {checklist.map((c) => (
              <div key={c.id} className="flex items-start gap-2.5 rounded-xl px-2 py-2 hover:bg-ink-50">
                <button onClick={() => { if (!c.auto) toggle(c.id); else setSection("shift"); }} title={c.auto ? "Open shift & cash" : "Toggle"}>
                  {c.done
                    ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-500" />
                    : <span className="mt-0.5 inline-block h-5 w-5 rounded-full border-2 border-ink-200" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-sm font-semibold", c.done ? "text-ink-400 line-through" : "text-ink-900")}>{c.label}</p>
                  <p className="text-[11px] text-ink-400">{c.note}</p>
                </div>
                {c.auto && <Badge tone={c.done ? "success" : "warning"}>{c.done ? "Done" : "Open"}</Badge>}
              </div>
            ))}
            <button onClick={() => redirect("orders")} className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-800">
              Open full restaurant workspace <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* POS                                                                 */
/* ------------------------------------------------------------------ */

function PosView({ ctx }: { ctx: Ctx }) {
  const { rid, menu, categories, customers, push, reload, openPay } = ctx;
  const [cart, setCart] = React.useState<Record<string, number>>({});
  const [orderType, setOrderType] = React.useState<"DINE_IN" | "TAKEAWAY" | "DELIVERY">("DINE_IN");
  const [table, setTable] = React.useState("T1");
  const [tables, setTables] = React.useState<string[]>(Array.from({ length: 12 }, (_, i) => `T${i + 1}`));
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [custOpen, setCustOpen] = React.useState(false);
  const [coupon, setCoupon] = React.useState("");
  const [manualDiscount, setManualDiscount] = React.useState("");
  const [discountReason, setDiscountReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const [method, setMethod] = React.useState("CASH");
  const [collectNow, setCollectNow] = React.useState(true);
  const [quote, setQuote] = React.useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("all");
  const [submitting, setSubmitting] = React.useState(false);
  const [receipt, setReceipt] = React.useState<OrderLite | null>(null);

  React.useEffect(() => {
    apiFetch<{ tables: string[] }>(`restaurant/tables?restaurantId=${rid}`)
      .then((d) => { if (d.tables?.length) { setTables(d.tables); setTable((t) => (d.tables.includes(t) ? t : d.tables[0])); } })
      .catch(() => { /* defaults are fine */ });
  }, [rid]);

  const lines = React.useMemo(
    () => Object.entries(cart)
      .map(([id, qty]) => {
        const item = menu.find((m) => m.id === id);
        return item ? { id, name: item.name, qty, unitPrice: item.basePrice } : null;
      })
      .filter((x): x is { id: string; name: string; qty: number; unitPrice: number } => !!x),
    [cart, menu],
  );
  const count = lines.reduce((a, l) => a + l.qty, 0);
  const localSubtotal = lines.reduce((a, l) => a + l.qty * l.unitPrice, 0);
  const cartKey = JSON.stringify(Object.entries(cart).sort());

  React.useEffect(() => {
    if (!lines.length) { setQuote(null); setQuoteErr(null); return; }
    let alive = true;
    const t = window.setTimeout(() => {
      apiFetch<Quote>("restaurant/pos/quote", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: rid,
          orderType,
          items: lines.map((l) => ({ itemId: l.id, name: l.name, qty: l.qty })),
          couponCode: coupon.trim() || undefined,
          manualDiscount: Math.max(0, Math.round(Number(manualDiscount) || 0)) || undefined,
          discountReason: discountReason.trim() || undefined,
        }),
      })
        .then((r) => { if (alive) { setQuote(r); setQuoteErr(null); } })
        .catch((e) => { if (alive) { setQuote(null); setQuoteErr(e instanceof Error ? e.message : "Could not price this cart."); } });
    }, 250);
    return () => { alive = false; window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, orderType, coupon, manualDiscount, discountReason, rid, menu]);

  const add = (id: string) => setCart((c) => ({ ...c, [id]: (c[id] ?? 0) + 1 }));
  const sub = (id: string) => setCart((c) => {
    const next = { ...c };
    const qty = (next[id] ?? 0) - 1;
    if (qty <= 0) delete next[id]; else next[id] = qty;
    return next;
  });
  const clear = () => { setCart({}); setCoupon(""); setManualDiscount(""); setDiscountReason(""); setNote(""); setCustomerName(""); setCustomerPhone(""); setAddress(""); };

  const suggestions = React.useMemo(() => {
    const term = customerName.trim().toLowerCase();
    if (term.length < 2) return [];
    const digits = term.replace(/\D/g, "");
    return customers.filter((c) => c.name.toLowerCase().includes(term) || (digits && c.phone.replace(/\D/g, "").includes(digits))).slice(0, 5);
  }, [customerName, customers]);

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return menu.filter((m) => (cat === "all" || m.categoryId === cat) && (!term || m.name.toLowerCase().includes(term)));
  }, [menu, q, cat]);

  const grouped = React.useMemo(() => {
    const map = new Map<string, MenuItemLite[]>();
    for (const m of filtered) {
      const c = categories.find((x) => x.id === m.categoryId)?.name ?? "Other";
      const arr = map.get(c) ?? [];
      arr.push(m);
      map.set(c, arr);
    }
    return [...map.entries()];
  }, [filtered, categories]);

  const checkout = async () => {
    if (!lines.length) return push("Add at least one item to the cart.", "error");
    if (quoteErr) return push("Fix the pricing issue before checkout.", "error");
    if ((Number(manualDiscount) || 0) > 0 && discountReason.trim().length < 3) return push("Add a reason for the manual discount.", "error");
    setSubmitting(true);
    try {
      const d = await apiFetch<{ order: OrderLite }>("orders", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: rid,
          customerName: customerName.trim() || (orderType === "DINE_IN" ? `Table ${table} guest` : "Walk-in guest"),
          customerPhone: customerPhone.trim() || "+977 9800000000",
          orderType,
          tableNo: orderType === "DINE_IN" ? Number(table.replace(/\D/g, "")) || undefined : undefined,
          address: orderType === "DELIVERY" ? address.trim() || undefined : undefined,
          items: lines.map((l) => ({ itemId: l.id, name: l.name, qty: l.qty, unitPrice: l.unitPrice })),
          note: note.trim() || undefined,
          counterSale: true,
          paymentMethod: method,
          markPaid: collectNow,
          couponCode: coupon.trim() || undefined,
          manualDiscount: Math.max(0, Math.round(Number(manualDiscount) || 0)) || undefined,
          discountReason: discountReason.trim() || undefined,
        }),
      });
      push(`Sale ${orderRef(d.order)} created${collectNow ? " · paid" : " · payment pending"}.`);
      setReceipt(d.order);
      clear();
      reload();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not complete the sale.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHead title="New counter sale" sub="Take dine-in, takeaway or delivery orders and collect payment instantly" />

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the menu…" aria-label="Search menu"
                className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setCat("all")} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", cat === "all" ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200")}>All</button>
              {categories.map((c) => (
                <button key={c.id} onClick={() => setCat(c.id)} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", cat === c.id ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200")}>{c.name}</button>
              ))}
            </div>
          </div>

          {grouped.length === 0 ? <Empty>No menu items match your search.</Empty> : grouped.map(([group, items]) => (
            <div key={group}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-400">{group}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {items.map((m) => {
                  const qty = cart[m.id] ?? 0;
                  const soldOut = m.available === false;
                  return (
                    <div key={m.id} className={cn("rounded-xl border bg-white p-3 shadow-card transition", soldOut ? "border-ink-100 opacity-60" : "border-ink-100 hover:border-brand-300")}>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-lg">{m.emoji ?? "🍽️"}</span>
                        {m.isVeg && <span className="rounded bg-green-50 px-1 py-0.5 text-[9px] font-bold text-green-700">VEG</span>}
                        {soldOut && <span className="rounded bg-red-50 px-1 py-0.5 text-[9px] font-bold text-red-600">SOLD OUT</span>}
                      </div>
                      <p className="mt-1 line-clamp-2 min-h-[2.2rem] text-xs font-semibold text-ink-900">{m.name}</p>
                      <p className="mt-0.5 text-xs font-bold text-ink-700">{formatNepaliRupees(m.basePrice)}</p>
                      {soldOut ? (
                        <p className="mt-2 text-[10px] font-semibold text-red-500">Unavailable</p>
                      ) : qty === 0 ? (
                        <button onClick={() => add(m.id)} className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-ink-900 px-2 py-1.5 text-[11px] font-bold text-white hover:bg-ink-800">
                          <Plus className="h-3 w-3" /> Add
                        </button>
                      ) : (
                        <div className="mt-2 flex items-center justify-between rounded-lg bg-ink-50 p-1">
                          <button onClick={() => sub(m.id)} className="rounded bg-white p-1 text-ink-700 shadow-sm hover:bg-ink-100"><Minus className="h-3 w-3" /></button>
                          <span className="text-xs font-bold text-ink-900">{qty}</span>
                          <button onClick={() => add(m.id)} className="rounded bg-white p-1 text-ink-700 shadow-sm hover:bg-ink-100"><Plus className="h-3 w-3" /></button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <Card className="lg:sticky lg:top-4">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2"><ShoppingCart className="h-4 w-4 text-brand-600" /> Current sale</span>
                <Badge tone="brand">{count} item{count === 1 ? "" : "s"}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-ink-100 p-1">
                {(["DINE_IN", "TAKEAWAY", "DELIVERY"] as const).map((t) => (
                  <button key={t} onClick={() => setOrderType(t)}
                    className={cn("rounded-lg px-2 py-1.5 text-[11px] font-bold transition", orderType === t ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-800")}>
                    {t === "DINE_IN" ? "Dine-in" : t === "TAKEAWAY" ? "Takeaway" : "Delivery"}
                  </button>
                ))}
              </div>

              {orderType === "DINE_IN" && (
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Table</span>
                  <select value={table} onChange={(e) => setTable(e.target.value)} className="h-9 w-full rounded-xl border border-ink-200 px-2 text-sm">
                    {tables.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              )}

              <div className="space-y-2">
                <div className="relative">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Customer name</span>
                  <input value={customerName}
                    onChange={(e) => { setCustomerName(e.target.value); setCustOpen(true); }}
                    onFocus={() => setCustOpen(true)}
                    placeholder="Walk-in guest"
                    className="h-9 w-full rounded-xl border border-ink-200 px-2.5 text-sm" />
                  {custOpen && suggestions.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-ink-200 bg-white shadow-lg">
                      {suggestions.map((c) => (
                        <button key={c.id} type="button"
                          onMouseDown={(e) => { e.preventDefault(); setCustomerName(c.name); setCustomerPhone(c.phone); setCustOpen(false); }}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-brand-50">
                          <span className="font-semibold text-ink-900">{c.name}</span>
                          <span className="text-ink-500">{c.phone}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Phone</span>
                  <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+977 …" className="h-9 w-full rounded-xl border border-ink-200 px-2.5 text-sm" />
                </div>
                {orderType === "DELIVERY" && (
                  <div>
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Delivery address</span>
                    <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, area, landmark…" aria-label="Delivery address" className="h-9 w-full rounded-xl border border-ink-200 px-2.5 text-sm" />
                  </div>
                )}
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto">
                {lines.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 px-3 py-6 text-center text-xs text-ink-400">Tap menu items to build the bill.</p>}
                {lines.map((l) => (
                  <div key={l.id} className="flex items-center gap-2 rounded-lg bg-ink-50 px-2 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-800">{l.name}</span>
                    <button onClick={() => sub(l.id)} className="rounded bg-white p-0.5 text-ink-600 hover:bg-ink-100"><Minus className="h-3 w-3" /></button>
                    <span className="w-5 text-center text-xs font-bold">{l.qty}</span>
                    <button onClick={() => add(l.id)} className="rounded bg-white p-0.5 text-ink-600 hover:bg-ink-100"><Plus className="h-3 w-3" /></button>
                    <span className="w-14 text-right text-xs font-bold text-ink-900">{formatNepaliRupees(l.qty * l.unitPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon code" className="h-9 min-w-0 flex-1 rounded-xl border border-ink-200 px-2.5 text-xs uppercase" />
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for kitchen" className="h-9 min-w-0 flex-1 rounded-xl border border-ink-200 px-2.5 text-xs" />
              </div>

              <div className="space-y-1.5 rounded-xl border border-dashed border-ink-200 p-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Manual discount</span>
                  <input type="number" min={0} value={manualDiscount} onChange={(e) => setManualDiscount(e.target.value)} placeholder="Rs. 0"
                    aria-label="Manual discount amount"
                    className="h-8 w-24 rounded-lg border border-ink-200 px-2 text-right text-xs" />
                  <span className="text-[10px] text-ink-400">max {formatNepaliRupees(quote?.itemSubtotal ?? localSubtotal)}</span>
                </div>
                {(Number(manualDiscount) || 0) > 0 && (
                  <input value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} placeholder="Reason (required) — e.g. regular guest, manager approved"
                    aria-label="Manual discount reason"
                    className="h-8 w-full rounded-lg border border-ink-200 px-2 text-xs" />
                )}
              </div>

              <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3 text-xs">
                {quote ? (
                  <>
                    <Row label="Subtotal" value={formatNepaliRupees(quote.itemSubtotal)} />
                    {(quote.couponDiscount ?? quote.discount) > 0 && (
                      <Row label={`Coupon${quote.coupon ? ` (${quote.coupon.code})` : ""}`} value={`-${formatNepaliRupees(quote.couponDiscount ?? quote.discount)}`} tone="text-emerald-600" />
                    )}
                    {(quote.manualDiscount ?? 0) > 0 && (
                      <Row label="Manual discount" value={`-${formatNepaliRupees(quote.manualDiscount ?? 0)}`} tone="text-emerald-600" />
                    )}
                    {quote.serviceFee > 0 && <Row label="Service fee" value={formatNepaliRupees(quote.serviceFee)} />}
                    {quote.deliveryFee > 0 && <Row label="Delivery fee" value={formatNepaliRupees(quote.deliveryFee)} />}
                    {quote.tax > 0 && <Row label="Tax" value={formatNepaliRupees(quote.tax)} />}
                    <div className="mt-1.5 flex items-center justify-between border-t border-ink-200 pt-1.5 text-sm font-bold text-ink-900">
                      <span>Total</span><span>{formatNepaliRupees(quote.total)}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <Row label="Subtotal" value={formatNepaliRupees(localSubtotal)} />
                    <p className="mt-1 text-[10px] text-ink-400">{quoteErr ? quoteErr : "Add items to see taxes and totals."}</p>
                  </>
                )}
              </div>

              <div>
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Payment method</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {PAY_METHODS.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button key={m.key} onClick={() => setMethod(m.key)} disabled={!collectNow}
                        className={cn("flex flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 text-[10px] font-bold transition disabled:opacity-40",
                          method === m.key ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-600 hover:bg-ink-50")}>
                        <Icon className="h-3.5 w-3.5" /> {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white px-2.5 py-2 text-xs font-semibold text-ink-700">
                <input type="checkbox" checked={collectNow} onChange={(e) => setCollectNow(e.target.checked)} className="h-4 w-4 accent-brand-600" />
                Collect payment now
                <span className="ml-auto text-[10px] font-normal text-ink-400">{collectNow ? "Paid at counter" : "Bill stays unpaid"}</span>
              </label>

              <button onClick={checkout} disabled={submitting || !lines.length}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
                {submitting ? "Creating sale…" : `Complete sale · ${formatNepaliRupees(quote?.total ?? localSubtotal)}`}
              </button>
              {lines.length > 0 && (
                <button onClick={clear} className="inline-flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-ink-400 hover:text-red-500">
                  <Trash2 className="h-3 w-3" /> Clear cart
                </button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal
        open={!!receipt}
        onClose={() => setReceipt(null)}
        title={<span className="flex items-center gap-2"><Receipt className="h-5 w-5 text-brand-600" /> {receipt && isUnpaid(receipt) ? "Sale created — payment pending" : "Sale complete"}</span>}
        size="sm"
        footer={
          <div className="flex w-full flex-wrap justify-end gap-2">
            <button onClick={() => setReceipt(null)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Next sale</button>
            {receipt && isUnpaid(receipt) && (
              <button onClick={() => { const r = receipt; setReceipt(null); openPay(r); }} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">Collect payment</button>
            )}
            <button onClick={() => {
              if (!receipt) return;
              ctx.print(receipt);
              push("Opening the print dialog…");
            }} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-700 hover:bg-ink-50"><Printer className="h-4 w-4" /> Print</button>
            <button onClick={async () => {
              if (!receipt) return;
              try { await navigator.clipboard.writeText(receiptText(receipt, ctx.data?.restaurant?.name ?? "Foodailo")); push("Receipt copied."); }
              catch { push("Could not copy the receipt.", "error"); }
            }} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Copy receipt</button>
          </div>
        }
      >
        {receipt && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
              <p className="font-mono text-xs font-bold text-brand-700">{orderRef(receipt)}</p>
              <p className="mt-1 font-display text-lg font-bold text-ink-900">{formatNepaliRupees(receipt.total)}</p>
              <p className="text-xs text-ink-500">{typeLabel(receipt)} · {receipt.customerName}</p>
              <p className="text-xs text-ink-500">{receipt.paymentMethod} · {receipt.paymentStatus}</p>
            </div>
            <div className="space-y-1">
              {receipt.items.map((i) => (
                <div key={`${i.itemId}-${i.name}`} className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate text-ink-700">{i.name} ×{i.qty}</span>
                  <span className="font-semibold text-ink-900">{formatNepaliRupees(i.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-0.5 border-t border-ink-100 pt-2 text-xs">
              <Row label="Subtotal" value={formatNepaliRupees(receipt.itemSubtotal)} />
              {receipt.discount > 0 && <Row label="Discount" value={`-${formatNepaliRupees(receipt.discount)}`} tone="text-emerald-600" />}
              {!!receipt.tax && <Row label="Tax" value={formatNepaliRupees(receipt.tax)} />}
              {!!receipt.serviceFee && <Row label="Service fee" value={formatNepaliRupees(receipt.serviceFee)} />}
              {!!receipt.deliveryFee && <Row label="Delivery fee" value={formatNepaliRupees(receipt.deliveryFee)} />}
              <div className="flex items-center justify-between border-t border-ink-200 pt-1.5 text-sm font-bold text-ink-900">
                <span>{receipt.paymentStatus === "PAID" ? "Total paid" : "Total due"}</span><span>{formatNepaliRupees(receipt.total)}</span>
              </div>
            </div>
            {receipt.note && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">Note: {receipt.note}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-ink-500">{label}</span>
      <span className={cn("font-semibold text-ink-800", tone)}>{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

const ORDER_TABS = [
  { id: "all", label: "All" },
  { id: "unpaid", label: "Unpaid" },
  { id: "open", label: "Open" },
  { id: "ready", label: "Ready" },
  { id: "done", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
] as const;

type OrderTab = (typeof ORDER_TABS)[number]["id"];

function OrdersView({ ctx }: { ctx: Ctx }) {
  const { orders, today, stats, busy, act, openPay, openSplit, push, data } = ctx;
  const [scope, setScope] = React.useState<"today" | "all">("today");
  const [tab, setTab] = React.useState<OrderTab>("all");
  const [q, setQ] = React.useState("");
  const [detail, setDetail] = React.useState<OrderLite | null>(null);

  const base = scope === "today" ? orders.filter((o) => o.placedAt.startsWith(today)) : orders;
  const searched = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return base;
    const digits = term.replace(/\D/g, "");
    return base.filter((o) =>
      o.id.toLowerCase().includes(term) ||
      o.customerName.toLowerCase().includes(term) ||
      (digits && o.customerPhone.replace(/\D/g, "").includes(digits)) ||
      (o.tableNo != null && `t${o.tableNo}`.includes(term)),
    );
  }, [base, q]);

  const filtered = searched.filter((o) => {
    if (tab === "all") return true;
    if (tab === "unpaid") return isUnpaid(o) && o.status !== "CANCELLED";
    if (tab === "open") return isOpen(o);
    if (tab === "ready") return o.status === "READY";
    if (tab === "done") return o.status === "DELIVERED";
    return o.status === "CANCELLED" || o.status === "FAILED" || o.status === "REFUNDED";
  });

  const copy = async (o: OrderLite) => {
    try { await navigator.clipboard.writeText(receiptText(o, data?.restaurant?.name ?? "Foodailo")); push("Receipt copied."); }
    catch { push("Could not copy the receipt.", "error"); }
  };

  return (
    <div className="space-y-4">
      <SectionHead title="Live orders & payments" sub={`${stats.openCount} open · ${stats.unpaidCount} unpaid · ${formatNepaliRupees(stats.sales)} collected today`} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl bg-ink-100 p-1">
          {(["today", "all"] as const).map((s) => (
            <button key={s} onClick={() => setScope(s)} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", scope === s ? "bg-white text-ink-900 shadow-sm" : "text-ink-500")}>
              {s === "today" ? "Today" : "All recent"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ORDER_TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cn("rounded-lg px-2.5 py-1.5 text-xs font-bold", tab === t.id ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200")}>{t.label}</button>
          ))}
        </div>
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, customer, phone, table…" aria-label="Search orders"
            className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty>{q.trim() ? `No orders match “${q.trim()}”.` : "No orders in this view."}</Empty>
      ) : (
        <div className="space-y-2">
          {filtered.map((o) => {
            const unpaid = isUnpaid(o) && o.status !== "CANCELLED";
            const terminal = ["DELIVERED", "CANCELLED", "FAILED", "REFUNDED"].includes(o.status);
            return (
              <div key={o.id} className={cn("rounded-2xl border bg-white p-3.5 shadow-card", unpaid ? "border-amber-200" : "border-ink-100")}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => setDetail(o)} className="font-mono text-xs font-bold text-brand-700 hover:underline">{orderRef(o)}</button>
                      <Badge tone={o.orderType === "DINE_IN" ? "brand" : o.orderType === "TAKEAWAY" ? "info" : "neutral"}>{typeLabel(o)}</Badge>
                      <OrderStatusBadge status={o.status as OrderStatus} />
                      <PaymentBadge status={o.paymentStatus as PaymentStatus} />
                      <span className="text-[11px] text-ink-400">{timeAgo(o.placedAt)}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink-900">{o.customerName} <span className="font-normal text-ink-400">· {o.customerPhone}</span></p>
                    <p className="text-xs text-ink-500">{itemSummary(o)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-base font-bold text-ink-900">{formatNepaliRupees(o.total)}</p>
                    <p className="text-[11px] text-ink-400">{o.paymentMethod}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-ink-50 pt-2.5">
                  {unpaid && !o.split && (
                    <button onClick={() => openPay(o)} className="rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-ink-800">Collect payment</button>
                  )}
                  {(unpaid || !!o.split) && (
                    <button onClick={() => openSplit(o)} className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100"><Split className="h-3 w-3" /> Split bill</button>
                  )}
                  {o.split && (
                    <Badge tone={o.paymentStatus === "PAID" ? "success" : "info"}>
                      {o.split.parts.filter((p) => p.paid).length}/{o.split.parts.length} partners paid
                    </Badge>
                  )}
                  {o.status === "PENDING" && (
                    <button disabled={busy === o.id} onClick={() => act(o.id, "CONFIRMED")} className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700 disabled:opacity-50">Accept order</button>
                  )}
                  {o.status === "CONFIRMED" && (
                    <button disabled={busy === o.id} onClick={() => act(o.id, "PREPARING")} className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-50">Send to kitchen</button>
                  )}
                  {o.status === "PREPARING" && (
                    <button disabled={busy === o.id} onClick={() => act(o.id, "READY")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50">Mark ready</button>
                  )}
                  {o.status === "READY" && (
                    <button disabled={busy === o.id} onClick={() => act(o.id, "DELIVERED")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50">Handed over</button>
                  )}
                  <button onClick={() => setDetail(o)} className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:bg-ink-50">Details</button>
                  <button onClick={() => copy(o)} className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:bg-ink-50">Copy receipt</button>
                  {!terminal && (
                    <button disabled={busy === o.id} onClick={() => act(o.id, "CANCELLED")} className="ml-auto rounded-lg px-2 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-50 disabled:opacity-50">Cancel</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!detail} onClose={() => setDetail(null)} title={<span className="flex items-center gap-2"><Receipt className="h-5 w-5 text-brand-600" /> {detail ? orderRef(detail) : ""}</span>} size="md"
        footer={detail ? (
          <div className="flex w-full flex-wrap justify-end gap-2">
            {isUnpaid(detail) && detail.status !== "CANCELLED" && (
              <button onClick={() => { const o = detail; setDetail(null); openPay(o); }} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Collect payment</button>
            )}
            <button onClick={() => detail && copy(detail)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-700 hover:bg-ink-50">Copy receipt</button>
            <button onClick={() => {
              if (!detail) return;
              ctx.print(detail);
              push("Opening the print dialog…");
            }} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-700 hover:bg-ink-50"><Printer className="h-4 w-4" /> Print</button>
          </div>
        ) : undefined}>
        {detail && (
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={detail.status as OrderStatus} />
              <PaymentBadge status={detail.paymentStatus as PaymentStatus} />
              <Badge tone="neutral">{typeLabel(detail)}</Badge>
              <span className="text-xs text-ink-400">{new Date(detail.placedAt).toLocaleString("en-GB")}</span>
            </div>
            <div className="rounded-xl bg-ink-50/60 p-3 text-xs">
              <p className="font-semibold text-ink-900">{detail.customerName}</p>
              <p className="text-ink-500">{detail.customerPhone}</p>
              {detail.note && <p className="mt-1 text-amber-700">Note: {detail.note}</p>}
            </div>
            <div className="space-y-1">
              {detail.items.map((i) => (
                <div key={`${i.itemId}-${i.name}`} className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 truncate text-ink-700">{i.name}{i.variation ? ` · ${i.variation}` : ""} ×{i.qty}</span>
                  <span className="font-semibold text-ink-900">{formatNepaliRupees(i.lineTotal)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-0.5 border-t border-ink-100 pt-2 text-xs">
              <Row label="Subtotal" value={formatNepaliRupees(detail.itemSubtotal)} />
              {detail.discount > 0 && <Row label="Discount" value={`-${formatNepaliRupees(detail.discount)}`} tone="text-emerald-600" />}
              {!!detail.tax && <Row label="Tax" value={formatNepaliRupees(detail.tax)} />}
              {!!detail.serviceFee && <Row label="Service fee" value={formatNepaliRupees(detail.serviceFee)} />}
              {!!detail.deliveryFee && <Row label="Delivery fee" value={formatNepaliRupees(detail.deliveryFee)} />}
              <div className="flex items-center justify-between border-t border-ink-200 pt-1.5 text-sm font-bold text-ink-900"><span>Total</span><span>{formatNepaliRupees(detail.total)}</span></div>
            </div>
            {detail.split && (
              <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-3 text-xs">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-brand-700">Split payment · {detail.split.mode === "equal" ? "equal shares" : "by food item"}</p>
                  <Badge tone={detail.paymentStatus === "PAID" ? "success" : "warning"}>
                    {detail.split.parts.filter((p) => p.paid).length}/{detail.split.parts.length} paid
                  </Badge>
                </div>
                {detail.split.parts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 py-0.5">
                    <span className="text-ink-700">{p.name}{p.method ? ` · ${p.method}` : ""}</span>
                    <span className={cn("font-bold", p.paid ? "text-emerald-600" : "text-ink-900")}>{formatNepaliRupees(p.amount)} · {p.paid ? "Paid" : "Pending"}</span>
                  </div>
                ))}
                <button onClick={() => { const o = detail; setDetail(null); openSplit(o); }} className="mt-2 inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100"><Split className="h-3 w-3" /> Manage partner shares</button>
              </div>
            )}
            {!!detail.events?.length && (
              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-ink-400">Timeline</p>
                <div className="space-y-1">
                  {detail.events.slice(-6).map((e) => (
                    <div key={e.id} className="flex items-center justify-between gap-2 rounded-lg bg-ink-50 px-2.5 py-1.5 text-[11px]">
                      <span className="text-ink-600">{e.note ?? `${e.from} → ${e.to}`}</span>
                      <span className="shrink-0 text-ink-400">{new Date(e.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pickup / handoff                                                    */
/* ------------------------------------------------------------------ */

function PickupView({ ctx }: { ctx: Ctx }) {
  const { todayOrders, busy, act, openPay, push } = ctx;
  const ready = todayOrders.filter((o) => o.status === "READY");
  const awaiting = todayOrders.filter((o) => o.status === "CONFIRMED" || o.status === "PREPARING");

  return (
    <div className="space-y-4">
      <SectionHead title="Pickup / handoff" sub="Ready orders waiting at the counter — hand over and settle the bill" right={<Badge tone={ready.length ? "success" : "neutral"}>{ready.length} ready</Badge>} />

      {ready.length === 0 ? <Empty>No orders ready for handoff right now. 👌</Empty> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {ready.map((o) => (
            <div key={o.id} className={cn("rounded-2xl border bg-white p-4 shadow-card", isUnpaid(o) ? "border-amber-300" : "border-emerald-200")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-bold text-brand-700">{orderRef(o)}</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink-900">{o.customerName}</p>
                  <p className="text-[11px] text-ink-500">{typeLabel(o)} · {o.customerPhone}</p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-ink-900">{formatNepaliRupees(o.total)}</p>
                  <PaymentBadge status={o.paymentStatus as PaymentStatus} />
                </div>
              </div>
              <div className="mt-2 rounded-xl bg-ink-50/70 px-3 py-2 text-xs text-ink-600">
                {o.items.map((i) => `${i.name} ×${i.qty}`).join(" · ")}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {isUnpaid(o) && <button onClick={() => openPay(o)} className="rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-ink-800">Collect payment</button>}
                <button disabled={busy === o.id} onClick={() => act(o.id, "DELIVERED")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50">Handed over</button>
                <button onClick={async () => {
                  try { await navigator.clipboard.writeText(receiptText(o, ctx.data?.restaurant?.name ?? "Foodailo")); push("Receipt copied."); }
                  catch { push("Could not copy the receipt.", "error"); }
                }} className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:bg-ink-50">Copy receipt</button>
                <button onClick={() => {
                  ctx.print(o);
                  push("Opening the print dialog…");
                }} className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:bg-ink-50"><Printer className="h-3 w-3" /> Print</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {awaiting.length > 0 && (
        <Card>
          <CardHeader><CardTitle>In the kitchen</CardTitle><CardDescription>Confirmed and cooking — ready soon</CardDescription></CardHeader>
          <CardContent className="space-y-1.5">
            {awaiting.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 px-3 py-2 text-xs">
                <span className="font-mono font-bold text-ink-800">{orderRef(o)}</span>
                <span className="min-w-0 flex-1 truncate text-ink-500">{o.customerName} · {itemSummary(o, 2)}</span>
                <OrderStatusBadge status={o.status as OrderStatus} />
                <span className="font-bold text-ink-900">{formatNepaliRupees(o.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Menu availability                                                   */
/* ------------------------------------------------------------------ */

function MenuView({ ctx }: { ctx: Ctx }) {
  const { rid, menu, categories, push, reload } = ctx;
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("all");
  const [busy, setBusy] = React.useState<string | null>(null);

  const list = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    return menu.filter((m) => (cat === "all" || m.categoryId === cat) && (!term || m.name.toLowerCase().includes(term)));
  }, [menu, q, cat]);

  const available = menu.filter((m) => m.available !== false).length;

  const toggle = async (m: MenuItemLite) => {
    setBusy(m.id);
    try {
      await apiFetch("restaurant/menu", { method: "POST", body: JSON.stringify({ action: "toggle-item", restaurantId: rid, itemId: m.id, available: m.available === false }) });
      push(m.available === false ? `${m.name} is back on the menu.` : `${m.name} marked sold out.`);
      reload();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update the item.", "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHead title="Menu availability" sub={`${available}/${menu.length} items live — mark items sold out to stop new orders`} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search items…" aria-label="Search menu items"
            className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setCat("all")} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", cat === "all" ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200")}>All</button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", cat === c.id ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200")}>{c.name}</button>
          ))}
        </div>
      </div>

      {list.length === 0 ? <Empty>No items match.</Empty> : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((m) => {
            const soldOut = m.available === false;
            return (
              <div key={m.id} className={cn("flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-card", soldOut ? "border-red-200" : "border-ink-100")}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-xl">{m.emoji ?? "🍽️"}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink-900">{m.name}</p>
                  <p className="text-[11px] text-ink-400">{formatNepaliRupees(m.basePrice)} · {soldOut ? "Sold out" : "Available"}</p>
                </div>
                <button onClick={() => toggle(m)} disabled={busy === m.id}
                  className={cn("shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition disabled:opacity-50",
                    soldOut ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border border-ink-200 text-ink-700 hover:bg-red-50 hover:text-red-600")}>
                  {busy === m.id ? "…" : soldOut ? "Restore" : "Sold out"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shift & cash                                                        */
/* ------------------------------------------------------------------ */

function ShiftView({ ctx }: { ctx: Ctx }) {
  const { rid, today, todayOrders, stats, attendance, data, push, reload } = ctx;
  const floatKey = `foodailo:cashier:float:${rid}:${today}`;
  const countedKey = `foodailo:cashier:counted:${rid}:${today}`;
  const [float, setFloat] = React.useState<number>(() => {
    try { const v = window.localStorage.getItem(floatKey); return v === null ? 2000 : Number(v) || 0; } catch { return 2000; }
  });
  const [counted, setCounted] = React.useState<string>(() => {
    try { return window.localStorage.getItem(countedKey) ?? ""; } catch { return ""; }
  });
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState<{ recipients: number; expected: number; variance: number; summary: string } | null>(null);
  const [punchBusy, setPunchBusy] = React.useState(false);

  React.useEffect(() => { try { window.localStorage.setItem(floatKey, String(float)); } catch { /* ignore */ } }, [float, floatKey]);
  React.useEffect(() => { try { window.localStorage.setItem(countedKey, counted); } catch { /* ignore */ } }, [counted, countedKey]);

  const expected = Math.round(float + stats.cashSales);
  const countedNum = counted.trim() === "" ? null : Number(counted);
  const variance = countedNum === null || Number.isNaN(countedNum) ? null : Math.round(countedNum - expected);
  const clockedIn = onDuty(attendance);
  const done = shiftFinished(attendance);
  const ordersSettled = todayOrders.filter((o) => o.paymentStatus === "PAID" && o.status !== "CANCELLED").length;

  const punch = async () => {
    setPunchBusy(true);
    try {
      const d = await apiFetch<{
        action: "clocked-in" | "clocked-out";
        at: string;
        todayHours: number;
        record?: { status?: string; lateMinutes?: number; note?: string };
      }>("attend/punch", { method: "POST", body: JSON.stringify({ restaurantId: rid }) });
      if (d.action === "clocked-out") {
        push(`Duty finished at ${d.at} — ${d.todayHours}h recorded today.`);
      } else {
        const flagged = d.record?.status === "ABSENT" || d.record?.status === "LATE" || d.record?.status === "LATE_REVIEW";
        if (flagged) {
          push(`Clocked in at ${d.at}, but the punch is flagged as ${String(d.record?.status).replace(/_/g, " ").toLowerCase()} — the owner has been notified.`, "error");
        } else {
          push(`Clocked in at ${d.at}. Have a great shift!`);
        }
      }
      reload();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update your attendance.", "error");
    } finally {
      setPunchBusy(false);
    }
  };

  const handover = async () => {
    if (countedNum === null || Number.isNaN(countedNum)) return push("Enter the counted cash before handover.", "error");
    setBusy(true);
    try {
      const d = await apiFetch<{ recipients: number; expected: number; variance: number; summary: string }>("restaurant/cashier/handover", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: rid,
          cashCollected: stats.cashSales,
          cardCollected: stats.cardSales,
          walletCollected: stats.walletSales,
          openingFloat: float,
          countedCash: countedNum,
          ordersClosed: ordersSettled,
          note,
        }),
      });
      setSent(d);
      push(`Cash handover sent to ${d.recipients} owner/manager(s).`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not send the handover.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHead title="Shift & cash drawer" sub="Clock in/out, reconcile the drawer and hand over the day" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock className="h-4.5 w-4.5 text-brand-600" /> My shift</CardTitle>
            <CardDescription>{attendance?.staff?.position ?? "Cashier"} · {attendance?.staff?.shift ?? "Shift"} shift</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className={cn("rounded-xl border px-4 py-3", clockedIn ? "border-emerald-200 bg-emerald-50" : done ? "border-ink-200 bg-ink-50" : "border-amber-200 bg-amber-50")}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className={cn("text-sm font-bold", clockedIn ? "text-emerald-800" : done ? "text-ink-700" : "text-amber-800")}>{clockedIn ? "On duty" : done ? "Shift finished" : "Not clocked in"}</p>
                  <p className="text-[11px] text-ink-500">
                    {clockedIn
                      ? `Since ${shiftStartedAt(attendance) ?? "—"}`
                      : done
                        ? `Clocked in ${attendance?.today?.checkedIn ?? "—"} · out ${attendance?.today?.checkedOut ?? "—"}${attendance?.today?.hours ? ` · ${attendance.today.hours}h` : ""}`
                        : `Shift starts ${attendance?.shiftStart ?? "09:00"}`}
                  </p>
                </div>
                <Badge tone={clockedIn ? "success" : done ? "neutral" : "warning"}>
                  {clockedIn ? "Active" : done ? "Done" : "Off duty"}
                </Badge>
              </div>
            </div>
            {attendance?.today?.note && (
              <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-800">{attendance.today.note}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <button onClick={punch} disabled={punchBusy}
                className={cn("inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50",
                  clockedIn ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700")}>
                <Clock className="h-3.5 w-3.5" /> {punchBusy ? "Saving…" : clockedIn ? "Clock out / end duty" : done ? "Clock in again" : "Clock in"}
              </button>
              <a href={`/attend?restaurantId=${rid}`} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50">
                <QrCode className="h-3.5 w-3.5" /> Open QR attendance
              </a>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-ink-50 px-2 py-2"><p className="text-[10px] uppercase text-ink-400">Cash</p><p className="text-sm font-bold text-ink-900">{formatNepaliRupees(stats.cashSales, { compact: true })}</p></div>
              <div className="rounded-xl bg-ink-50 px-2 py-2"><p className="text-[10px] uppercase text-ink-400">Card</p><p className="text-sm font-bold text-ink-900">{formatNepaliRupees(stats.cardSales, { compact: true })}</p></div>
              <div className="rounded-xl bg-ink-50 px-2 py-2"><p className="text-[10px] uppercase text-ink-400">Wallet</p><p className="text-sm font-bold text-ink-900">{formatNepaliRupees(stats.walletSales, { compact: true })}</p></div>
            </div>
            <p className="text-[11px] text-ink-400">Staff: {attendance?.staff?.name ?? data?.staff?.name ?? "—"} · {data?.restaurant?.name ?? ""}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Wallet className="h-4.5 w-4.5 text-brand-600" /> Cash drawer</CardTitle>
            <CardDescription>Opening float + cash sales, then count the drawer</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Opening float</span>
                <input type="number" min={0} value={float} onChange={(e) => setFloat(Number(e.target.value) || 0)} className="h-9 w-full rounded-xl border border-ink-200 px-2.5 text-sm" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Counted cash</span>
                <input type="number" min={0} value={counted} onChange={(e) => setCounted(e.target.value)} placeholder="0" className="h-9 w-full rounded-xl border border-ink-200 px-2.5 text-sm" />
              </label>
            </div>
            <div className="space-y-1 rounded-xl border border-ink-100 bg-ink-50/60 p-3 text-xs">
              <Row label="Opening float" value={formatNepaliRupees(float)} />
              <Row label="Cash sales today" value={formatNepaliRupees(stats.cashSales)} />
              <div className="flex items-center justify-between border-t border-ink-200 pt-1 text-sm font-bold text-ink-900"><span>Expected in drawer</span><span>{formatNepaliRupees(expected)}</span></div>
              {variance !== null && (
                <div className={cn("flex items-center justify-between rounded-lg px-2 py-1 text-sm font-bold", variance === 0 ? "bg-emerald-50 text-emerald-700" : variance > 0 ? "bg-blue-50 text-blue-700" : "bg-red-50 text-red-700")}>
                  <span>{variance === 0 ? "Balanced" : variance > 0 ? "Over by" : "Short by"}</span>
                  <span>{formatNepaliRupees(Math.abs(variance))}</span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setCounted(String(expected))} className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:bg-ink-50">Count = expected</button>
              <button onClick={() => setCounted("")} className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-[11px] font-bold text-ink-700 hover:bg-ink-50">Clear count</button>
              <span className="ml-auto self-center text-[11px] text-ink-400">{ordersSettled} settled bill(s)</span>
            </div>
            <div>
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Handover note (optional)</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Change needed, pending bills, anything the next shift should know…"
                className="w-full rounded-xl border border-ink-200 p-2.5 text-xs outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
            </div>
            <button onClick={handover} disabled={busy}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-ink-800 disabled:opacity-50">
              <Share2 className="h-4 w-4" /> {busy ? "Sending…" : "Send cash handover to owner"}
            </button>
            {sent && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <p className="font-bold">Handover sent to {sent.recipients} owner/manager(s).</p>
                <p className="mt-0.5">Expected {formatNepaliRupees(sent.expected)} · variance {formatNepaliRupees(Math.abs(sent.variance))} {sent.variance === 0 ? "(balanced)" : sent.variance > 0 ? "(over)" : "(short)"}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Daily report                                                        */
/* ------------------------------------------------------------------ */

function ReportView({ ctx }: { ctx: Ctx }) {
  const { rid, data, today, todayOrders, stats, push } = ctx;
  const [summary, setSummary] = React.useState("");
  const [audience, setAudience] = React.useState<"all" | "owner">("owner");
  const [shareOpen, setShareOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [history, setHistory] = React.useState<{ at: string; to: string; recipients: number; names: string[] }[]>([]);

  const paid = todayOrders.filter((o) => o.paymentStatus === "PAID" && o.status !== "CANCELLED");
  const unpaid = todayOrders.filter((o) => isUnpaid(o) && o.status !== "CANCELLED");

  const byMethod = React.useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const o of paid) {
      const key = isCash(o.paymentMethod) ? "Cash" : isCard(o.paymentMethod) ? "Card" : isWallet(o.paymentMethod) ? "Wallet / QR" : o.paymentMethod || "Other";
      const prev = map.get(key) ?? { count: 0, total: 0 };
      map.set(key, { count: prev.count + 1, total: prev.total + o.total });
    }
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [paid]);

  const byType = React.useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const o of todayOrders.filter((x) => x.status !== "CANCELLED")) {
      const key = o.orderType === "DINE_IN" ? "Dine-in" : o.orderType === "TAKEAWAY" ? "Takeaway" : o.orderType === "DELIVERY" ? "Delivery" : "Corporate";
      const prev = map.get(key) ?? { count: 0, total: 0 };
      map.set(key, { count: prev.count + 1, total: prev.total + o.total });
    }
    return [...map.entries()];
  }, [todayOrders]);

  const topItems = React.useMemo(() => {
    const map = new Map<string, { qty: number; revenue: number }>();
    for (const o of todayOrders.filter((x) => x.status !== "CANCELLED")) {
      for (const i of o.items) {
        const prev = map.get(i.name) ?? { qty: 0, revenue: 0 };
        map.set(i.name, { qty: prev.qty + i.qty, revenue: prev.revenue + i.lineTotal });
      }
    }
    return [...map.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 8);
  }, [todayOrders]);

  React.useEffect(() => {
    setSummary(`Cashier report: ${formatNepaliRupees(stats.sales)} collected from ${stats.paidCount} paid bill(s) across ${stats.orders} order(s). Cash ${formatNepaliRupees(stats.cashSales)}, card ${formatNepaliRupees(stats.cardSales)}, wallet ${formatNepaliRupees(stats.walletSales)}. ${stats.unpaidCount} unpaid bill(s) worth ${formatNepaliRupees(stats.unpaidAmount)}. Average ticket ${formatNepaliRupees(stats.avgTicket)}.`);
  }, [stats]);

  const report = () => ({
    title: "Cashier daily report",
    subtitle: `${data?.restaurant?.name ?? "Restaurant"} · ${today}`,
    meta: [
      ["Prepared by", data?.staff?.name ?? "Cashier"],
      ["Role", data?.roleDef?.title ?? data?.staff?.position ?? "Cashier"],
      ["Collected", formatNepaliRupees(stats.sales)],
      ["Paid bills", String(stats.paidCount)],
      ["Unpaid bills", String(stats.unpaidCount)],
      ["Average ticket", formatNepaliRupees(stats.avgTicket)],
    ] as [string, string][],
    sections: [
      {
        title: "Payment mix",
        columns: [{ label: "Method", w: 160 }, { label: "Bills", w: 80 }, { label: "Amount", w: 120 }],
        rows: byMethod.map(([m, v]) => [m, v.count, formatNepaliRupees(v.total)]),
        totals: ["Total", paid.length, formatNepaliRupees(stats.sales)],
      },
      {
        title: "Order types",
        columns: [{ label: "Type", w: 160 }, { label: "Orders", w: 80 }, { label: "Value", w: 120 }],
        rows: byType.map(([m, v]) => [m, v.count, formatNepaliRupees(v.total)]),
      },
      {
        title: "Top sellers",
        columns: [{ label: "Item", w: 220 }, { label: "Qty", w: 80 }, { label: "Revenue", w: 120 }],
        rows: topItems.map(([name, v]) => [name, v.qty, formatNepaliRupees(v.revenue)]),
      },
      {
        title: "Unpaid bills",
        columns: [{ label: "Order", w: 110 }, { label: "Customer", w: 150 }, { label: "Method", w: 90 }, { label: "Amount", w: 90 }],
        rows: unpaid.map((o) => [orderRef(o), o.customerName, o.paymentMethod, formatNepaliRupees(o.total)]),
        totals: ["Pending", "", "", formatNepaliRupees(stats.unpaidAmount)],
      },
    ],
    foot: summary,
  });

  const download = () => {
    downloadPdf(buildReportPdf(report()), `Cashier_Report_${rid}_${today}.pdf`);
    push("Cashier report PDF downloaded.");
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary); push("Report summary copied."); }
    catch { push("Could not copy the summary.", "error"); }
  };

  const share = async () => {
    setBusy(true);
    try {
      const d = await apiFetch<{ recipients: number; recipientList?: { id: string; name: string; role: string }[] }>("restaurant/kitchen/share-report", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, audience, title: audience === "owner" ? "Cashier report for owner" : "Cashier report shared with team", summary }),
      });
      const names = (d.recipientList ?? []).map((r) => r.name);
      setHistory((h) => [{ at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), to: audience === "owner" ? "Owner" : "Owner & on-duty staff", recipients: d.recipients, names }, ...h].slice(0, 5));
      push(`Report shared — ${d.recipients} teammate(s) notified${names.length ? `: ${names.slice(0, 3).join(", ")}${names.length > 3 ? "…" : ""}` : ""}.`);
      setShareOpen(false);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not share the report.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHead title="Daily cashier report" sub={`${data?.restaurant?.name ?? "Restaurant"} · ${today}`} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Collected" value={formatNepaliRupees(stats.sales, { compact: true })} hint={`${stats.paidCount} paid bills`} icon={<Wallet className="h-5 w-5" />} />
        <StatCard label="Cash / Card" value={`${formatNepaliRupees(stats.cashSales, { compact: true })} / ${formatNepaliRupees(stats.cardSales, { compact: true })}`} hint={`Wallet ${formatNepaliRupees(stats.walletSales, { compact: true })}`} icon={<Banknote className="h-5 w-5" />} />
        <StatCard label="Unpaid" value={formatNepaliRupees(stats.unpaidAmount, { compact: true })} hint={`${stats.unpaidCount} bills to collect`} icon={<BellRing className="h-5 w-5" />} warn={stats.unpaidCount > 0} />
        <StatCard label="Average ticket" value={formatNepaliRupees(stats.avgTicket)} hint={`${stats.orders} orders today`} icon={<BarChart3 className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Payment mix</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {byMethod.length === 0 ? <p className="text-xs text-ink-400">No paid bills yet.</p> : byMethod.map(([m, v]) => (
              <div key={m} className="flex items-center justify-between gap-2 rounded-lg bg-ink-50 px-2.5 py-1.5 text-xs">
                <span className="font-semibold text-ink-800">{m} <span className="font-normal text-ink-400">· {v.count}</span></span>
                <span className="font-bold text-ink-900">{formatNepaliRupees(v.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Order types</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {byType.length === 0 ? <p className="text-xs text-ink-400">No orders yet.</p> : byType.map(([m, v]) => (
              <div key={m} className="flex items-center justify-between gap-2 rounded-lg bg-ink-50 px-2.5 py-1.5 text-xs">
                <span className="font-semibold text-ink-800">{m} <span className="font-normal text-ink-400">· {v.count}</span></span>
                <span className="font-bold text-ink-900">{formatNepaliRupees(v.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top sellers</CardTitle></CardHeader>
          <CardContent className="space-y-1.5">
            {topItems.length === 0 ? <p className="text-xs text-ink-400">No items sold yet.</p> : topItems.slice(0, 6).map(([name, v]) => (
              <div key={name} className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate text-ink-700">{name}</span>
                <span className="shrink-0 font-bold text-ink-900">{v.qty} · {formatNepaliRupees(v.revenue, { compact: true })}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Share2 className="h-4.5 w-4.5 text-brand-600" /> Share the report</CardTitle>
          <CardDescription>Send the daily summary to the owner and the on-duty team, or download a PDF</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className="w-full rounded-xl border border-ink-200 p-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100" />
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setShareOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800"><Share2 className="h-4 w-4" /> Share report</button>
            <button onClick={download} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-bold text-ink-700 hover:bg-ink-50"><Download className="h-4 w-4" /> Download PDF</button>
            <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-bold text-ink-700 hover:bg-ink-50"><Copy className="h-4 w-4" /> Copy summary</button>
          </div>
        </CardContent>
      </Card>

      {unpaid.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4.5 w-4.5 text-amber-500" /> Unpaid bills</CardTitle><CardDescription>Collect before closing the shift</CardDescription></CardHeader>
          <CardContent className="space-y-1.5">
            {unpaid.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2 text-xs">
                <span className="font-mono font-bold text-ink-900">{orderRef(o)}</span>
                <span className="min-w-0 flex-1 truncate text-ink-600">{o.customerName} · {typeLabel(o)}</span>
                <span className="font-bold text-ink-900">{formatNepaliRupees(o.total)}</span>
                <button onClick={() => ctx.openPay(o)} className="rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-ink-800">Collect</button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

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

      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title={<span className="flex items-center gap-2"><Share2 className="h-5 w-5 text-brand-600" /> Share cashier report</span>} size="sm"
        footer={
          <div className="flex w-full justify-end gap-2">
            <button onClick={() => setShareOpen(false)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
            <button onClick={share} disabled={busy} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">{busy ? "Sharing…" : "Share now"}</button>
          </div>
        }>
        <div className="space-y-3">
          {([
            { id: "owner", label: "Owner only", desc: "Private summary for the restaurant owner" },
            { id: "all", label: "Owner & on-duty team", desc: "Also notifies managers and staff currently on shift" },
          ] as const).map((a) => (
            <button key={a.id} onClick={() => setAudience(a.id)}
              className={cn("w-full rounded-xl border px-3 py-2.5 text-left transition", audience === a.id ? "border-brand-400 bg-brand-50" : "border-ink-200 hover:bg-ink-50")}>
              <p className="text-sm font-bold text-ink-900">{a.label}</p>
              <p className="text-[11px] text-ink-500">{a.desc}</p>
            </button>
          ))}
          <p className="rounded-xl bg-ink-50 px-3 py-2 text-[11px] text-ink-500">Recipients get an in-app + push notification. This demo simulates delivery — no real SMS/email is sent.</p>
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Payment modal (shared by orders / pickup / overview)                */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Split bill / payment partners                                       */
/* ------------------------------------------------------------------ */

interface DraftPartner { name: string; phone: string }

function splitSummary(o: OrderLite, restaurantName: string) {
  const s = o.split;
  if (!s) return receiptText(o, restaurantName);
  const collected = s.parts.filter((p) => p.paid).reduce((a, p) => a + p.amount, 0);
  const lines = [
    restaurantName,
    `Split bill ${orderRef(o)} · ${new Date(s.createdAt).toLocaleString("en-GB")}`,
    `Total ${formatNepaliRupees(o.total)} · ${s.mode === "equal" ? "Divided equally" : "Paid by food item"}`,
    "",
    ...s.parts.map((p) => {
      const items = p.itemIndexes.length
        ? o.items.filter((_, i) => p.itemIndexes.includes(i)).map((it) => `${it.name} ×${it.qty}`).join(", ")
        : "Equal share";
      return `${p.name}${p.phone ? ` (${p.phone})` : ""} — ${formatNepaliRupees(p.amount)} · ${p.paid ? `PAID${p.method ? ` (${p.method})` : ""}` : "PENDING"}\n    ${items}`;
    }),
    "",
    `Collected ${formatNepaliRupees(collected)} of ${formatNepaliRupees(o.total)}`,
    s.note ? `Note: ${s.note}` : "",
    "Thank you — powered by Foodailo",
  ];
  return lines.filter((l) => l.trim() !== "").join("\n");
}

function SplitView({ ctx, target }: { ctx: Ctx; target: OrderLite | null }) {
  const { orders, today, push, reload, print, data } = ctx;
  const candidates = React.useMemo(
    () => orders.filter((o) => !["CANCELLED", "FAILED", "REFUNDED"].includes(o.status) && (isUnpaid(o) || !!o.split)),
    [orders],
  );
  const [orderId, setOrderId] = React.useState(target?.id ?? candidates[0]?.id ?? "");
  React.useEffect(() => { if (target) setOrderId(target.id); }, [target]);
  const order = candidates.find((o) => o.id === orderId) ?? candidates[0] ?? null;
  const split = order?.split ?? null;

  const resetDraft = React.useCallback((o: OrderLite | null) => {
    const parts = o?.split?.parts ?? [];
    setMode(parts.length && o?.split?.mode === "items" ? "items" : "equal");
    setPartners(parts.length
      ? parts.map((p) => ({ name: p.name, phone: p.phone ?? "" }))
      : [{ name: "Friend 1", phone: "" }, { name: "Friend 2", phone: "" }]);
    setAssignments(parts.length && o?.split?.mode === "items"
      ? o.items.map((_, i) => { const idx = parts.findIndex((p) => p.itemIndexes.includes(i)); return idx >= 0 ? idx : 0; })
      : (o?.items ?? []).map((_, i) => i % 2));
    setNote(o?.split?.note ?? "");
    setMethods({});
  }, []);
  React.useEffect(() => { resetDraft(order); }, [order?.id, resetDraft]);

  const [mode, setMode] = React.useState<"equal" | "items">("equal");
  const [partners, setPartners] = React.useState<DraftPartner[]>([{ name: "Friend 1", phone: "" }, { name: "Friend 2", phone: "" }]);
  const [assignments, setAssignments] = React.useState<number[]>([]);
  const [note, setNote] = React.useState("");
  const [methods, setMethods] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [paying, setPaying] = React.useState<string | null>(null);

  const preview = React.useMemo(() => {
    if (!order || partners.length < 2) return [];
    const total = Math.max(0, order.total);
    const n = partners.length;
    if (mode === "equal") {
      const each = Math.floor(total / n);
      const remainder = total - each * n;
      return partners.map((p, i) => ({ ...p, amount: each + (i < remainder ? 1 : 0), itemIndexes: [] as number[] }));
    }
    const subs = partners.map(() => 0);
    order.items.forEach((it, i) => {
      const idx = assignments[i] ?? 0;
      if (idx >= 0 && idx < n) subs[idx] += Number(it.lineTotal) || 0;
    });
    const subTotal = subs.reduce((a, b) => a + b, 0) || 1;
    const amounts = subs.map((s) => Math.round((total * s) / subTotal));
    amounts[n - 1] = Math.max(0, amounts[n - 1] + (total - amounts.reduce((a, b) => a + b, 0)));
    return partners.map((p, i) => ({
      ...p,
      amount: amounts[i],
      itemIndexes: order.items.map((_, ix) => ((assignments[ix] ?? 0) === i ? ix : -1)).filter((ix) => ix >= 0),
    }));
  }, [order, partners, assignments, mode]);

  const createSplit = async () => {
    if (!order) return push("Pick an unpaid order to split first.", "error");
    if (partners.length < 2) return push("Add at least two payment partners.", "error");
    const names = partners.map((p) => p.name.trim().toLowerCase());
    if (names.some((n) => !n) || new Set(names).size !== names.length) return push("Give every partner a unique name.", "error");
    if (mode === "items") {
      if (assignments.length !== order.items.length || assignments.some((a) => !Number.isInteger(a) || a < 0 || a >= partners.length)) {
        return push("Assign every food item to one of the partners.", "error");
      }
      if (new Set(assignments).size !== partners.length) return push("Every partner needs at least one food item (or use an equal split).", "error");
    }
    setSaving(true);
    try {
      const d = await apiFetch<{ order: OrderLite }>("restaurant/orders/split", {
        method: "POST",
        body: JSON.stringify({
          orderId: order.id,
          mode,
          partners: partners.map((p) => ({ name: p.name.trim(), phone: p.phone.trim() || undefined })),
          assignments: mode === "items" ? assignments : undefined,
          note: note.trim() || undefined,
        }),
      });
      push(`Bill split saved for ${d.order.split?.parts.length ?? partners.length} partners.`);
      reload();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not save the split.", "error");
    } finally { setSaving(false); }
  };

  const payPart = async (part: PaymentPartnerLite) => {
    if (!order) return;
    const method = methods[part.id] ?? "CASH";
    setPaying(part.id);
    try {
      const d = await apiFetch<{ settled: boolean }>("restaurant/orders/split/payment", {
        method: "POST",
        body: JSON.stringify({ orderId: order.id, partId: part.id, method }),
      });
      push(d.settled
        ? `${orderRef(order)} fully settled — every partner has paid.`
        : `${part.name} paid ${formatNepaliRupees(part.amount)} · ${PAY_METHODS.find((m) => m.key === method)?.label ?? method}.`);
      reload();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not collect this share.", "error");
    } finally { setPaying(null); }
  };

  const cancelSplit = async () => {
    if (!order) return;
    setSaving(true);
    try {
      await apiFetch("restaurant/orders/split/cancel", { method: "POST", body: JSON.stringify({ orderId: order.id }) });
      push("Bill split cancelled — the bill is unpaid again.");
      reload();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not cancel the split.", "error");
    } finally { setSaving(false); }
  };

  if (!candidates.length) {
    return (
      <div className="space-y-3">
        <SectionHead title="Split bill · payment partners" sub="Share one order bill between friends or payment partners." />
        <Empty>No unpaid bills to split right now. Create a counter sale with payment collected later, then come back here.</Empty>
      </div>
    );
  }

  const paidCount = split?.parts.filter((p) => p.paid).length ?? 0;
  const collected = split?.parts.filter((p) => p.paid).reduce((a, p) => a + p.amount, 0) ?? 0;

  return (
    <div className="space-y-4">
      <SectionHead title="Split bill · payment partners" sub="Divide the total equally, or let each friend pay for the food they ordered." />

      <Card>
        <CardContent className="space-y-3 p-4">
          <div>
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Order to split</span>
            <select value={order?.id ?? ""} onChange={(e) => setOrderId(e.target.value)} aria-label="Order to split"
              className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {candidates.map((o) => (
                <option key={o.id} value={o.id}>
                  {orderRef(o)} · {o.customerName} · {formatNepaliRupees(o.total)}{o.split ? " · split active" : ""}
                </option>
              ))}
            </select>
          </div>
          {order && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2 text-xs">
              <div>
                <p className="font-semibold text-ink-900">{itemSummary(order, 5)}</p>
                <p className="text-ink-500">{typeLabel(order)} · {timeAgo(order.placedAt)} · {order.items.length} item lines</p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-ink-900">{formatNepaliRupees(order.total)}</p>
                <PaymentBadge status={order.paymentStatus as PaymentStatus} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">How should the bill be shared?</CardTitle>
          <CardDescription>Both options are calculated on the full bill including tax and fees.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-ink-100 p-1">
            {(["equal", "items"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={cn("rounded-lg px-3 py-2 text-xs font-bold transition", mode === m ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-800")}>
                {m === "equal" ? "Divide equally" : "Pay by food item"}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Payment partners</span>
              <button onClick={() => setPartners((p) => [...p, { name: `Friend ${p.length + 1}`, phone: "" }])}
                className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2 py-1 text-[11px] font-bold text-ink-700 hover:bg-ink-50">
                <Plus className="h-3 w-3" /> Add partner
              </button>
            </div>
            {partners.map((p, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">{i + 1}</span>
                <input value={p.name} onChange={(e) => setPartners((list) => list.map((x, ix) => ix === i ? { ...x, name: e.target.value } : x))}
                  placeholder={`Partner ${i + 1} name`} aria-label={`Partner ${i + 1} name`}
                  className="h-9 min-w-0 flex-1 rounded-xl border border-ink-200 px-2.5 text-sm" />
                <input value={p.phone} onChange={(e) => setPartners((list) => list.map((x, ix) => ix === i ? { ...x, phone: e.target.value } : x))}
                  placeholder="Phone (optional)" aria-label={`Partner ${i + 1} phone`}
                  className="h-9 w-36 rounded-xl border border-ink-200 px-2.5 text-sm" />
                <button disabled={partners.length <= 2} onClick={() => { setPartners((list) => list.filter((_, ix) => ix !== i)); setAssignments((a) => a.map((v) => v === i ? 0 : v > i ? v - 1 : v)); }}
                  aria-label={`Remove partner ${i + 1}`}
                  className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>

          {mode === "items" && order && (
            <div className="space-y-1.5 rounded-xl border border-dashed border-ink-200 p-3">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Who pays for each food item?</span>
              {order.items.map((it, i) => (
                <div key={`${it.itemId}-${i}`} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="min-w-0 flex-1 text-ink-700">{it.name} <span className="text-ink-400">×{it.qty}</span></span>
                  <span className="font-semibold text-ink-900">{formatNepaliRupees(it.lineTotal)}</span>
                  <select value={assignments[i] ?? 0} onChange={(e) => setAssignments((a) => { const next = [...a]; next[i] = Number(e.target.value); return next; })}
                    aria-label={`Payer for ${it.name}`}
                    className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs">
                    {partners.map((p, ix) => <option key={ix} value={ix}>{p.name.trim() || `Partner ${ix + 1}`}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}

          {preview.length > 0 && (
            <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-ink-400">Share preview</p>
              <div className="space-y-1.5">
                {preview.map((p, i) => (
                  <div key={i} className="flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900">{p.name || `Partner ${i + 1}`}</p>
                      <p className="truncate text-[11px] text-ink-400">
                        {mode === "equal" ? "Equal share" : p.itemIndexes.length ? order?.items.filter((_, ix) => p.itemIndexes.includes(ix)).map((it) => it.name).join(", ") : "No items selected"}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-ink-900">{formatNepaliRupees(p.amount)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between border-t border-ink-200 pt-2 text-sm font-bold text-ink-900">
                <span>Total</span><span>{formatNepaliRupees(preview.reduce((a, p) => a + p.amount, 0))}</span>
              </div>
            </div>
          )}

          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional) — e.g. birthday table, friends from office"
            aria-label="Split note" className="h-9 w-full rounded-xl border border-ink-200 px-2.5 text-sm" />

          <button onClick={createSplit} disabled={saving || !order} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800 disabled:opacity-50">
            <Split className="h-4 w-4" /> {saving ? "Saving…" : split ? "Update split" : "Create split & collect shares"}
          </button>
        </CardContent>
      </Card>

      {split && order && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Partner payments</CardTitle>
            <CardDescription>
              {split.mode === "equal" ? "Divided equally" : "Each friend pays for their own food"} · {paidCount} of {split.parts.length} paid · {formatNepaliRupees(collected)} collected
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-2 overflow-hidden rounded-full bg-ink-100">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${split.parts.length ? (paidCount / split.parts.length) * 100 : 0}%` }} />
            </div>

            {split.parts.map((p) => (
              <div key={p.id} className={cn("rounded-xl border p-3", p.paid ? "border-emerald-200 bg-emerald-50/50" : "border-amber-200 bg-amber-50/40")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-ink-900">{p.name}</p>
                      <Badge tone={p.paid ? "success" : "warning"}>{p.paid ? "Paid" : "Awaiting payment"}</Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-500">
                      {p.phone ? `${p.phone} · ` : ""}
                      {p.itemIndexes.length ? order.items.filter((_, i) => p.itemIndexes.includes(i)).map((it) => `${it.name} ×${it.qty}`).join(", ") : "Equal share"}
                    </p>
                  </div>
                  <p className="text-lg font-bold text-ink-900">{formatNepaliRupees(p.amount)}</p>
                </div>
                {p.paid ? (
                  <p className="mt-2 text-[11px] font-semibold text-emerald-700">
                    Collected via {p.method ?? "cash"}{p.paidAt ? ` · ${new Date(p.paidAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <select value={methods[p.id] ?? "CASH"} onChange={(e) => setMethods((m) => ({ ...m, [p.id]: e.target.value }))}
                      aria-label={`Payment method for ${p.name}`}
                      className="h-9 rounded-xl border border-ink-200 bg-white px-2 text-xs font-semibold">
                      {PAY_METHODS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
                    </select>
                    <button disabled={paying === p.id} onClick={() => payPart(p)}
                      className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
                      {paying === p.id ? "Collecting…" : `Collect ${formatNepaliRupees(p.amount)}`}
                    </button>
                  </div>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3">
              <button onClick={() => {
                if (order) print(order, splitSummary(order, data?.restaurant?.name ?? "Foodailo"));
                push("Opening the split summary for printing…");
              }} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50"><Printer className="h-3.5 w-3.5" /> Print summary</button>
              <button onClick={async () => {
                if (!order) return;
                try { await navigator.clipboard.writeText(splitSummary(order, data?.restaurant?.name ?? "Foodailo")); push("Split summary copied."); }
                catch { push("Could not copy the split summary.", "error"); }
              }} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3 py-2 text-xs font-bold text-ink-700 hover:bg-ink-50"><Copy className="h-3.5 w-3.5" /> Copy summary</button>
              {paidCount === 0 && (
                <button disabled={saving} onClick={cancelSplit} className="ml-auto rounded-xl px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-50 disabled:opacity-50">Cancel split</button>
              )}
            </div>
            {paidCount === split.parts.length && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Bill settled in full — {split.parts.length} partner payments recorded on {orderRef(order)}.</p>
            )}
          </CardContent>
        </Card>
      )}

      <p className="text-[11px] text-ink-400">Demo only — partner shares are recorded on the order; no card, wallet or bank transfer is charged.</p>
    </div>
  );
}

function PaymentModal({ order, rid, onClose, onDone, onSplit }: { order: OrderLite | null; rid: string; onClose: () => void; onDone: () => void; onSplit: () => void }) {
  const { push } = useToast();
  const [method, setMethod] = React.useState("CASH");
  const [received, setReceived] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!order) return;
    setMethod(isCash(order.paymentMethod) ? "CASH" : isCard(order.paymentMethod) ? "CARD" : isWallet(order.paymentMethod) ? "QR" : "CASH");
    setReceived("");
  }, [order]);

  if (!order) return null;
  const total = order.total;
  const receivedNum = received.trim() === "" ? null : Number(received);
  const change = receivedNum !== null && !Number.isNaN(receivedNum) ? receivedNum - total : null;
  const cashInsufficient = method === "CASH" && receivedNum !== null && receivedNum < total;

  const collect = async () => {
    if (method === "CASH" && receivedNum !== null && receivedNum < total) return push("Cash received is less than the bill total.", "error");
    setBusy(true);
    try {
      await apiFetch("restaurant/orders/payment", { method: "POST", body: JSON.stringify({ orderId: order.id, method }) });
      push(`${orderRef(order)} marked paid (${PAY_METHODS.find((m) => m.key === method)?.label ?? method}).`);
      onDone();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not collect the payment.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={<span className="flex items-center gap-2"><Wallet className="h-5 w-5 text-brand-600" /> Collect payment</span>} size="sm"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={onSplit} className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-100"><Split className="h-4 w-4" /> Split with friends</button>
          <button onClick={collect} disabled={busy || cashInsufficient} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
            {busy ? "Collecting…" : `Collect ${formatNepaliRupees(total)}`}
          </button>
        </div>
      }>
      <div className="space-y-3">
        <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-bold text-brand-700">{orderRef(order)}</p>
              <p className="mt-0.5 text-sm font-semibold text-ink-900">{order.customerName}</p>
              <p className="text-[11px] text-ink-500">{typeLabel(order)} · {order.paymentMethod}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-ink-900">{formatNepaliRupees(total)}</p>
              <PaymentBadge status={order.paymentStatus as PaymentStatus} />
            </div>
          </div>
        </div>

        <div>
          <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Payment method</span>
          <div className="grid grid-cols-3 gap-1.5">
            {PAY_METHODS.map((m) => {
              const Icon = m.icon;
              return (
                <button key={m.key} onClick={() => setMethod(m.key)}
                  className={cn("flex flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-[10px] font-bold transition",
                    method === m.key ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-600 hover:bg-ink-50")}>
                  <Icon className="h-4 w-4" /> {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {method === "CASH" && (
          <div className="space-y-2">
            <label className="block">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-ink-400">Cash received (optional)</span>
              <input type="number" min={0} value={received} onChange={(e) => setReceived(e.target.value)} placeholder={String(total)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[total, 500, 1000, 2000].filter((v, i, a) => a.indexOf(v) === i && v >= total).map((v) => (
                <button key={v} onClick={() => setReceived(String(v))} className="rounded-lg border border-ink-200 px-2.5 py-1 text-[11px] font-bold text-ink-700 hover:bg-ink-50">{formatNepaliRupees(v)}</button>
              ))}
            </div>
            {change !== null && (
              <div className={cn("flex items-center justify-between rounded-xl px-3 py-2 text-sm font-bold", change >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600")}>
                <span>{change >= 0 ? "Change to return" : "Short by"}</span>
                <span>{formatNepaliRupees(Math.abs(change))}</span>
              </div>
            )}
          </div>
        )}

        <p className="rounded-xl bg-ink-50 px-3 py-2 text-[11px] text-ink-500">This records the payment on the order and closes the bill. Demo only — no card terminal or wallet is charged.</p>
      </div>
    </Modal>
  );
}
