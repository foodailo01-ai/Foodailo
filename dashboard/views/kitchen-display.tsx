"use client";

import * as React from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { PaymentBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { Play, Check, Timer, User, Phone, UtensilsCrossed, Bell, CookingPot, ExternalLink, PackageCheck } from "lucide-react";
import { cn, formatNepaliRupees } from "@/lib/utils";

type OrderFull = {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerName: string;
  customerPhone: string;
  status:
    | "PENDING"
    | "CONFIRMED"
    | "PREPARING"
    | "READY"
    | "RIDER_ASSIGNED"
    | "PICKED_UP"
    | "ON_THE_WAY"
    | "DELIVERED"
    | "CANCELLED"
    | "FAILED"
    | "REFUNDED";
  items: { name: string; qty: number; unitPrice: number; variation?: string | null; addons?: string[] }[];
  total: number;
  paymentStatus: string;
  orderType: "DELIVERY" | "TAKEAWAY" | "DINE_IN" | "CORPORATE";
  tableNo: number | null;
  note: string | null;
  placedAt: string;
  kitchenDelayedAt: string | null;
  riderName?: string | null;
};

type KitchenColumn = "NEW" | "PREPARING" | "READY" | "DELAYED" | "DELIVERY";

const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"] as const;

interface KitchenBoardProps {
  rid: string;
  variant?: "panel" | "tv";
}

export function KitchenDisplay({ rid, variant = "panel" }: KitchenBoardProps) {
  const tv = variant === "tv";
  const { push } = useToast();
  const [orders, setOrders] = React.useState<OrderFull[]>([]);
  const [restaurantName, setRestaurantName] = React.useState("Kitchen");
  const [loading, setLoading] = React.useState(true);
  const [target, setTarget] = React.useState(20);
  const [now, setNow] = React.useState(Date.now());
  const [busy, setBusy] = React.useState<string | null>(null);
  const [simulating, setSimulating] = React.useState(false);

  const refresh = React.useCallback(async () => {
    try {
      const d = await apiFetch<{ orders: OrderFull[] }>(`restaurant/orders?restaurantId=${rid}`);
      setOrders(d.orders ?? []);
      if (!restaurantName || restaurantName === "Kitchen") setRestaurantName(d.orders[0]?.restaurantName ?? "Kitchen");
    } catch {
      push("Could not load kitchen orders.", "error");
    } finally {
      setLoading(false);
    }
  }, [rid, push, restaurantName]);

  React.useEffect(() => {
    refresh();
    const tick = setInterval(() => setNow(Date.now()), 10_000);
    const poll = setInterval(refresh, 15_000);
    return () => {
      clearInterval(tick);
      clearInterval(poll);
    };
  }, [refresh]);

  const move = async (orderId: string, status: string | string[], note?: string) => {
    const steps = Array.isArray(status) ? status : [status];
    setBusy(orderId);
    try {
      let last = steps[0];
      for (const step of steps) {
        const d = await apiFetch<{ order: OrderFull }>("restaurant/orders/status", {
          method: "POST",
          body: JSON.stringify({ orderId, status: step, note }),
        });
        last = step;
        setOrders((prev) => prev.map((o) => (o.id === orderId ? d.order : o)));
      }
      push(`OKR order ${orderId} → ${last.replace(/_/g, " ")}.`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Update failed.", "error");
    } finally {
      setBusy(null);
    }
  };

  const simulate = async () => {
    setSimulating(true);
    try {
      const d = await apiFetch<{ order: OrderFull }>("restaurant/orders/simulate", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid }),
      });
      setOrders((prev) => [d.order, ...prev]);
      push(`${d.order.id} dropped into NEW.`);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not simulate order.", "error");
    } finally {
      setSimulating(false);
    }
  };

  const active = orders.filter((o) => (ACTIVE_STATUSES as readonly string[]).includes(o.status));

  const targetSec = target * 60;
  const isLate = (o: OrderFull) => !!o.kitchenDelayedAt || now - new Date(o.placedAt).getTime() > targetSec;
  const inKitchen = (o: OrderFull) => o.status === "PENDING" || o.status === "CONFIRMED" || o.status === "PREPARING";

  const board: Record<KitchenColumn, OrderFull[]> = {
    NEW: active.filter((o) => (o.status === "PENDING" || o.status === "CONFIRMED") && !isLate(o)),
    PREPARING: active.filter((o) => o.status === "PREPARING" && !isLate(o)),
    READY: active.filter((o) => o.status === "READY"),
    DELAYED: active.filter((o) => isLate(o) && inKitchen(o)),
    DELIVERY: active.filter((o) => o.status === "RIDER_ASSIGNED" || o.status === "PICKED_UP" || o.status === "ON_THE_WAY"),
  };

  const load = active.length;
  const kitchenLoad = load >= 7 ? "HIGH" : load >= 3 ? "MEDIUM" : "LOW";
  const suggested = Math.min(Math.round(target + Math.max(0, load - 1) * 1.5), 60);
  const completedToday = orders.filter((o) => o.status === "DELIVERED" || o.status === "CANCELLED").length;

  return (
    <div className={cn(tv && "bg-ink-950")}>
      {tv ? (
        <div className="flex h-screen flex-col overflow-hidden bg-[#14110E] text-white">
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-3 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600"><CookingPot className="h-5 w-5" /></span>
              <div>
                <h1 className="font-display text-xl font-bold">Kitchen Display</h1>
                <p className="text-sm text-white/50">{restaurantName}</p>
              </div>
            </div>
            <div className="hidden items-center gap-6 md:flex">
              <LoadBadge load={kitchenLoad} />
              <div className="text-right">
                <p className="text-xs text-white/50">Suggested prep</p>
                <p className="font-display text-lg font-bold text-brand-400">{suggested} min</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-white/50">Live</p>
                <p className="font-mono text-lg font-semibold">{new Date(now).toLocaleTimeString("en-GB")}</p>
              </div>
              <Link href="/dashboard/restaurant" className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-sm hover:bg-white/10">
                <ExternalLink className="h-4 w-4" /> Back
              </Link>
            </div>
          </div>
          <div className="min-h-0 flex-1 p-3">
            <KitchenColumns board={board} now={now} targetSec={targetSec} busy={busy} tv onAction={move} />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-ink-900">Kitchen display</h2>
              <p className="mt-0.5 text-xs text-ink-400">
                Live board of {restaurantName} — auto-refreshes every 15s. {load} active orders.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <LoadBadge load={kitchenLoad} />
              <label className="flex items-center gap-2 text-xs font-semibold text-ink-500">
                Target
                <select
                  value={target}
                  onChange={(e) => setTarget(Number(e.target.value))}
                  className="h-9 rounded-xl border border-ink-200 bg-white px-2 text-sm font-semibold text-ink-800"
                >
                  {[10, 15, 20, 25, 30].map((t) => (
                    <option key={t} value={t}>{t} min</option>
                  ))}
                </select>
              </label>
              <Button size="sm" variant="outline" onClick={simulate} disabled={simulating} title="Demo only — injects a realistic inbound order">
                <Bell className="h-4 w-4" /> Demo: incoming order
              </Button>
              <Button size="sm" variant="dark" href="/kitchen" target="_blank">
                <ExternalLink className="h-4 w-4" /> Open kitchen TV
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
            <KitchenColumns board={board} now={now} targetSec={targetSec} busy={busy} onAction={move} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-100 bg-white px-4 py-3 text-xs text-ink-500">
            <p>
              Suggested preparation time: <span className="font-bold text-ink-900">{suggested} minutes</span> — target {target} min adjusted for {load} active order{load === 1 ? "" : "s"} and kitchen load.
            </p>
            <p>
              Completed today: <span className="font-bold text-success">{completedToday}</span> · Delayed: <span className="font-bold text-danger">{board.DELAYED.length}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function KitchenColumns({
  board,
  now,
  targetSec,
  busy,
  tv,
  onAction,
}: {
  board: Record<KitchenColumn, OrderFull[]>;
  now: number;
  targetSec: number;
  busy: string | null;
  tv?: boolean;
  onAction: (orderId: string, status: string | string[], note?: string) => void;
}) {
  const cols: { key: KitchenColumn; label: string; tone: string; dot: string }[] = [
    { key: "NEW", label: "New", tone: "border-t-sky-500", dot: "bg-sky-500" },
    { key: "PREPARING", label: "Preparing", tone: "border-t-amber-500", dot: "bg-amber-500" },
    { key: "READY", label: "Ready", tone: "border-t-green-500", dot: "bg-green-500" },
    {
      key: "DELIVERY",
      label: "Out for delivery",
      tone: "border-t-indigo-500",
      dot: "bg-indigo-500",
    },
    { key: "DELAYED", label: "Delayed", tone: "border-t-red-500", dot: "bg-red-500" },
  ];

  return (
    <div className={cn("grid h-full gap-3", tv ? "grid-cols-5" : "grid-cols-1 lg:grid-cols-5")}>
      {cols.map((c) => (
        <div key={c.key} className={cn("flex min-h-0 flex-col rounded-2xl border border-t-4", tv ? "border-white/10 bg-white/5" : "bg-ink-50/60", c.tone)}>
          <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5">
            <span className={cn("flex items-center gap-1.5 text-sm font-bold", tv ? "text-white" : "text-ink-900")}>
              {!tv && <span className={cn("h-2 w-2 rounded-full", c.dot)} />}
              {c.label}
            </span>
            <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", tv ? "bg-white/10 text-white/80" : "bg-white shadow-sm", !tv && (c.dot === "bg-red-500" ? "text-red-600" : "text-ink-600"))}>
              {board[c.key].length}
            </span>
          </div>
          <div className={cn("min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2.5", tv && "overscroll-contain pr-1.5")}>
            {board[c.key].length === 0 ? (
              <div className={cn("rounded-xl border border-dashed py-8 text-center text-xs", tv ? "border-white/10 text-white/40" : "border-ink-200 text-ink-400")}>
                {c.key === "NEW" ? "No new orders" : c.key === "DELAYED" ? "Nothing delayed 🎉" : c.key === "DELIVERY" ? "No deliveries on the road" : `Nothing ${c.label.toLowerCase()}`}
              </div>
            ) : (
              board[c.key].map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  now={now}
                  targetSec={targetSec}
                  column={c.key}
                  busy={busy === o.id}
                  tv={tv}
                  onAction={onAction}
                />
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function OrderCard({
  order,
  now,
  targetSec,
  column,
  busy,
  tv,
  onAction,
}: {
  order: OrderFull;
  now: number;
  targetSec: number;
  column: KitchenColumn;
  busy: boolean;
  tv?: boolean;
  onAction: (id: string, status: string | string[], note?: string) => void;
}) {
  const elapsed = Math.max(0, now - new Date(order.placedAt).getTime());
  const mm = Math.floor(elapsed / 60_000);
  const ss = Math.floor((elapsed % 60_000) / 1000);
  const over = elapsed > targetSec;
  const dineIn = order.orderType === "DINE_IN";
  // The TV board is read from across the kitchen, so every label steps up a size.
  const label = tv ? "text-sm" : "text-xs";
  const body = tv ? "text-[15px]" : "text-xs";
  const strong = tv ? "text-base" : "text-xs";
  const icon = tv ? "h-4 w-4" : "h-3 w-3";

  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 rounded-xl border p-2.5 transition-shadow",
        tv ? "border-white/10 bg-white/5 hover:bg-white/10" : "border-ink-100 bg-white shadow-soft",
        over && "border-red-400 ring-1 ring-red-300",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={cn("flex items-center gap-1.5 font-mono font-bold", label, tv ? "text-white" : "text-ink-900")}>
            {order.id}
            {dineIn && order.tableNo && (
              <span className={cn("rounded-md font-bold", tv ? "bg-brand-500/20 px-1.5 py-0.5 text-brand-200" : "bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700")}>
                <UtensilsCrossed className={cn("mr-0.5 inline", tv ? "h-3 w-3" : "h-2.5 w-2.5")} />T{order.tableNo}
              </span>
            )}
          </p>
          <p className={cn(label, tv ? "text-white/60" : "text-ink-400")}>
            {order.items.reduce((a, i) => a + i.qty, 0)} items · {dineIn ? "Dine-in" : order.orderType.toLowerCase()}
          </p>
        </div>
        <Timer className={cn(tv ? "h-5 w-5" : "h-4 w-4", "shrink-0", over ? "text-red-500" : tv ? "text-white/40" : "text-ink-300")} />
      </div>

      <div className={cn("grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 rounded-lg p-2", label, tv ? "bg-white/5" : "bg-ink-50/70")}>
        <span className={tv ? "text-white/50" : "text-ink-400"}>Elapsed</span>
        <span className={cn("text-right font-mono font-bold", strong, over ? "text-red-600" : tv ? "text-white" : "text-ink-900")}>
          {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
          {over && " · late"}
        </span>
        <ProgressBar pct={Math.min(100, (elapsed / targetSec) * 100)} tv={tv} />
      </div>

      <div className={cn("space-y-1 rounded-lg px-2 py-1.5", label, tv ? "bg-white/5" : "bg-ink-50/70")}>
        <p className={cn("flex items-center gap-1.5 font-semibold", strong, tv ? "text-white" : "text-ink-800")}>
          <User className={cn(icon, "text-brand-500")} /> {order.customerName}
        </p>
        <p className={cn("flex items-center gap-1.5", body, tv ? "text-white/70" : "text-ink-500")}>
          <Phone className={icon} /> {order.customerPhone}
        </p>
        {order.note && <p className={cn("italic", body, tv ? "text-amber-300/90" : "text-amber-700")}>“{order.note}”</p>}
      </div>

      <div className="space-y-1.5">
        {order.items.map((i, idx) => (
          <div key={idx}>
            <div className={cn("flex items-start justify-between gap-2", body, tv ? "text-white/90" : "text-ink-700")}>
              <span className="font-semibold leading-snug">{i.qty} × {i.name}</span>
              <span className={cn("shrink-0 font-mono", tv ? "text-white/50" : "text-ink-400")}>{formatNepaliRupees(i.qty * i.unitPrice)}</span>
            </div>
            {i.variation && (
              <p className={cn("pl-3 leading-snug", label, tv ? "text-white/60" : "text-ink-500")}>{i.variation}</p>
            )}
            {!!i.addons?.length && (
              <p className={cn("pl-3 font-semibold leading-snug", label, tv ? "text-amber-300" : "text-brand-700")}>
                + {i.addons.join(", ")}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className={cn("flex items-center justify-between border-t border-dashed pt-2", label)}>
        <PaymentBadge status={order.paymentStatus as never} />
        <span className={cn("font-bold", strong, tv ? "text-white" : "text-ink-900")}>{formatNepaliRupees(order.total)}</span>
      </div>

      <div className={cn("grid gap-1.5", tv ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2")}>
        {column === "NEW" && (
          <>
            {order.status === "PENDING" && <ActionButton tv={tv} disabled={busy} tone="primary" label="Accept" icon={<Check />} onClick={() => onAction(order.id, "CONFIRMED")} />}
            <ActionButton
              tv={tv}
              disabled={busy}
              tone="dark"
              label="Start prep"
              icon={<Play />}
              full
              onClick={() => onAction(order.id, order.status === "PENDING" ? ["CONFIRMED", "PREPARING"] : "PREPARING")}
            />
            <ActionButton tv={tv} disabled={busy} tone="ghost" label="Reject" onClick={() => onAction(order.id, "CANCELLED", "Rejected by kitchen")} />
          </>
        )}
        {column === "PREPARING" && (
          <>
            <ActionButton tv={tv} disabled={busy} tone="success" label="Mark ready" icon={<Check />} onClick={() => onAction(order.id, "READY")} />
            <ActionButton tv={tv} disabled={busy} tone="danger" label="Delayed" icon={<Timer />} onClick={() => onAction(order.id, "DELAYED", "Hit prep target")} />
            <ActionButton tv={tv} disabled={busy} tone="ghost" label="Reject" onClick={() => onAction(order.id, "CANCELLED", "Rejected by kitchen")} />
          </>
        )}
        {column === "READY" && (
          <>
            {dineIn ? (
              <ActionButton tv={tv} disabled={busy} tone="success" label="Serve table" icon={<UtensilsCrossed />} onClick={() => onAction(order.id, "DELIVERED")} />
            ) : (
              <ActionButton tv={tv} disabled={busy} tone="info" label="Hand to rider" icon={<User />} onClick={() => onAction(order.id, "RIDER_ASSIGNED")} />
            )}
          </>
        )}
        {column === "DELIVERY" && (
          <>
            {order.status === "RIDER_ASSIGNED" && (
              <ActionButton tv={tv} disabled={busy} tone="info" label="Mark picked up" icon={<Check />} onClick={() => onAction(order.id, "PICKED_UP")} />
            )}
            {(order.status === "PICKED_UP" || order.status === "ON_THE_WAY") && (
              <ActionButton tv={tv} disabled={busy} tone="success" label="Mark delivered" icon={<PackageCheck />} onClick={() => onAction(order.id, "DELIVERED")} />
            )}
            {order.riderName && (
              <span className={cn("col-span-2 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs", tv ? "bg-white/5 text-white/70" : "bg-ink-50 text-ink-500")}>
                <User className="h-3 w-3" /> {order.riderName}
              </span>
            )}
          </>
        )}
        {column === "DELAYED" && (
          <>
            {order.status === "PENDING" && <ActionButton tv={tv} disabled={busy} tone="primary" label="Accept" icon={<Check />} onClick={() => onAction(order.id, "CONFIRMED")} />}
            {(order.status === "PENDING" || order.status === "CONFIRMED") && (
              <ActionButton
                tv={tv}
                disabled={busy}
                tone="dark"
                label="Start prep"
                icon={<Play />}
                full
                onClick={() => onAction(order.id, order.status === "PENDING" ? ["CONFIRMED", "PREPARING"] : "PREPARING")}
              />
            )}
            {order.status === "PREPARING" && <ActionButton tv={tv} disabled={busy} tone="success" label="Mark ready" icon={<Check />} onClick={() => onAction(order.id, "READY")} />}
            <ActionButton tv={tv} disabled={busy} tone="ghost" label="Clear flag" onClick={() => onAction(order.id, "CLEAR_DELAY")} />
          </>
        )}
      </div>
    </div>
  );
}

function ProgressBar({ pct, tv }: { pct: number; tv?: boolean }) {
  return (
    <span className={cn("col-span-2 h-1.5 w-full overflow-hidden rounded-full", tv ? "bg-white/15" : "bg-ink-100")}>
      <span className={cn("block h-full rounded-full", pct >= 100 ? "bg-red-500" : "bg-brand-500")} style={{ width: `${Math.min(pct, 100)}%` }} />
    </span>
  );
}

function ActionButton({
  label,
  icon,
  tone,
  tv,
  disabled,
  full,
  onClick,
}: {
  label: string;
  icon?: React.ReactNode;
  tone: "primary" | "success" | "info" | "danger" | "ghost" | "dark";
  tv?: boolean;
  disabled?: boolean;
  full?: boolean;
  onClick: () => void;
}) {
  const tones: Record<string, string> = {
    primary: "bg-brand-600 text-white hover:bg-brand-700",
    success: "bg-green-600 text-white hover:bg-green-700",
    info: "bg-sky-600 text-white hover:bg-sky-700",
    danger: "bg-red-600 text-white hover:bg-red-700",
    dark: "bg-ink-900 text-white hover:bg-ink-800",
    ghost: tv ? "border border-white/20 text-white/80 hover:bg-white/10" : "border border-ink-200 text-ink-600 hover:bg-ink-100",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-[13px] font-bold transition-colors disabled:opacity-50",
        tones[tone],
        tv ? "min-h-[60px] py-4 text-[15px]" : "",
        full ? "col-span-2" : "",
      )}
    >
      {icon && <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      {label}
    </button>
  );
}

function LoadBadge({ load }: { load: "LOW" | "MEDIUM" | "HIGH" }) {
  const tone = load === "HIGH" ? "danger" : load === "MEDIUM" ? "warning" : "success";
  const label = `${load} KITCHEN LOAD`;
  return <Badge tone={tone} className="text-[11px]">{label}</Badge>;
}