"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  ChefHat,
  ClipboardCheck,
  Clock,
  Home,
  MapPin,
  PackageCheck,
  Receipt,
  RefreshCw,
  Sparkles,
  Store,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { cn, formatNepaliRupees, timeAgo } from "@/lib/utils";

type LookupOrder = {
  id: string;
  restaurantName: string;
  restaurantId?: string | null;
  status: string;
  statusLabel: string;
  orderType: string;
  total: number;
  itemCount: number;
  placedAt: string;
  estimatedAt: string | null;
  deliveryEta: string | null;
  pickupEta: string | null;
  deliveredAt: string | null;
};

const ACTIVE = ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"];
const TERMINAL = ["DELIVERED", "CANCELLED", "FAILED", "REFUNDED"];

const DELIVERY_STEPS: { key: string; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "CONFIRMED", label: "Order confirmed", hint: "The restaurant accepted your order.", icon: ClipboardCheck },
  { key: "PREPARING", label: "In the kitchen", hint: "Your food is being prepared fresh.", icon: ChefHat },
  { key: "READY", label: "Ready for pickup", hint: "Packed and waiting for the rider.", icon: PackageCheck },
  { key: "RIDER_ASSIGNED", label: "Rider assigned", hint: "A delivery partner is heading to the restaurant.", icon: Bike },
  { key: "PICKED_UP", label: "Picked up", hint: "Your order is on the way.", icon: Bike },
  { key: "ON_THE_WAY", label: "Nearby", hint: "The rider is close to your address.", icon: MapPin },
  { key: "DELIVERED", label: "Delivered", hint: "Enjoy your meal!", icon: Home },
];

const PICKUP_STEPS: typeof DELIVERY_STEPS = [
  { key: "CONFIRMED", label: "Order confirmed", hint: "The restaurant accepted your order.", icon: ClipboardCheck },
  { key: "PREPARING", label: "In the kitchen", hint: "Your food is being prepared fresh.", icon: ChefHat },
  { key: "READY", label: "Ready for pickup", hint: "Collect it at the counter.", icon: Store },
];

const STATUS_TONE: Record<string, string> = {
  PENDING: "bg-ink-100 text-ink-700",
  CONFIRMED: "bg-sky-50 text-sky-800",
  PREPARING: "bg-amber-50 text-amber-800",
  READY: "bg-violet-50 text-violet-800",
  RIDER_ASSIGNED: "bg-brand-50 text-brand-800",
  PICKED_UP: "bg-brand-50 text-brand-800",
  ON_THE_WAY: "bg-brand-50 text-brand-800",
  DELIVERED: "bg-green-50 text-green-800",
  CANCELLED: "bg-red-50 text-red-800",
  FAILED: "bg-red-50 text-red-800",
  REFUNDED: "bg-red-50 text-red-800",
};

function formatCountdown(targetMs: number, now: number) {
  const diff = targetMs - now;
  if (diff <= 0) return "Arriving any moment";
  const total = Math.floor(diff / 1000);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function useNow(active: boolean) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

/** Stylised route map — deliberately lightweight for the demo, no map SDK required. */
function RouteMap({ progress, live, status }: { progress: number; live: boolean; status: string }) {
  const t = Math.min(0.96, Math.max(0.06, progress));
  // Quadratic Bézier from restaurant (52,170) to home (348,56) with control (200,10).
  const x = (1 - t) * (1 - t) * 52 + 2 * (1 - t) * t * 200 + t * t * 348;
  const y = (1 - t) * (1 - t) * 170 + 2 * (1 - t) * t * 10 + t * t * 56;
  const cancelled = ["CANCELLED", "FAILED", "REFUNDED"].includes(status);

  return (
    <div
      className="relative h-56 overflow-hidden rounded-2xl border border-ink-100 bg-[#F3F4F6] sm:h-64"
      style={{
        backgroundImage:
          "linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px), linear-gradient(135deg, #fafafa 0%, #eef2f7 100%)",
        backgroundSize: "38px 38px, 38px 38px, 100% 100%",
      }}
      aria-label="Delivery route map"
      role="img"
    >
      <svg viewBox="0 0 400 220" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M52 170 Q200 10 348 56" fill="none" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" />
        <path d="M52 170 Q200 10 348 56" fill="none" stroke="#d1d5db" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round" />
        {!cancelled && (
          <path
            d="M52 170 Q200 10 348 56"
            fill="none"
            stroke="#C74E00"
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset={1 - t}
            style={{ transition: "stroke-dashoffset 900ms ease" }}
          />
        )}
      </svg>

      <span className="absolute flex flex-col items-center" style={{ left: "13%", top: "77%", transform: "translate(-50%, -50%)" }}>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-ink-900 text-white shadow-lg">
          <Store className="h-4 w-4" />
        </span>
        <span className="mt-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink-700 shadow-sm">Restaurant</span>
      </span>

      <span className="absolute flex flex-col items-center" style={{ left: "87%", top: "25%", transform: "translate(-50%, -50%)" }}>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-brand-700 text-white shadow-lg">
          <Home className="h-4 w-4" />
        </span>
        <span className="mt-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink-700 shadow-sm">You</span>
      </span>

      {!cancelled && (
        <span
          className="absolute z-10 flex flex-col items-center transition-all duration-700 ease-out"
          style={{ left: `${(x / 400) * 100}%`, top: `${(y / 220) * 100}%`, transform: "translate(-50%, -50%)" }}
        >
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white bg-brand-800 text-white shadow-xl">
            {live && <span className="absolute inset-0 animate-ping rounded-full bg-brand-600/40" />}
            <Bike className="relative h-5 w-5" />
          </span>
        </span>
      )}

      <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink-600 shadow-sm backdrop-blur">
        <span className={cn("h-1.5 w-1.5 rounded-full", live ? "animate-pulse bg-success" : "bg-ink-300")} />
        {live ? "Live tracking" : "Route preview"}
      </span>
    </div>
  );
}

export function TrackOrder({ orderId }: { orderId: string }) {
  const [order, setOrder] = React.useState<LookupOrder | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = React.useState<number | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const active = !!order && ACTIVE.includes(order.status);
  const now = useNow(active);

  React.useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const poll = async (first: boolean) => {
      try {
        const res = await fetch(`/api/orders/lookup?id=${encodeURIComponent(orderId)}`, { cache: "no-store" });
        const body = (await res.json().catch(() => ({}))) as { error?: string; data?: { order: LookupOrder } };
        if (!alive) return;
        if (!res.ok || !body.data?.order) {
          setError(body.error ?? "We couldn't find that order. Check the link or place a new order.");
          setLoading(false);
          return;
        }
        setOrder(body.data.order);
        setError(null);
        setUpdatedAt(Date.now());
        setLoading(false);
        if (ACTIVE.includes(body.data.order.status)) timer = setTimeout(() => poll(false), 8000);
      } catch {
        if (!alive) return;
        if (first) setError("Network hiccup — try refreshing the page.");
        setLoading(false);
      }
    };

    setLoading(true);
    poll(true);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [orderId, refreshKey]);

  if (loading) {
    return (
      <div className="container-x max-w-3xl py-16">
        <div className="h-8 w-40 animate-pulse rounded bg-ink-100" />
        <div className="mt-4 h-64 animate-pulse rounded-3xl bg-ink-100" />
        <div className="mt-4 h-40 animate-pulse rounded-3xl bg-ink-100" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container-x flex min-h-[60vh] max-w-lg flex-col items-center justify-center py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-500">
          <Receipt className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink-900">Order not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">{error ?? "This order may have expired when the demo server reset."}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button href="/order">Order something new</Button>
          <Button variant="outline" href="/">Back home</Button>
        </div>
      </div>
    );
  }

  const steps = order.orderType === "DELIVERY" ? DELIVERY_STEPS : PICKUP_STEPS;
  const cancelled = ["CANCELLED", "FAILED", "REFUNDED"].includes(order.status);
  const delivered = order.status === "DELIVERED";
  const reachedIndex = order.status === "PENDING" ? -1 : steps.findIndex((s) => s.key === order.status);
  const stepIndex = delivered ? steps.length - 1 : reachedIndex;
  const progress = cancelled ? 0 : stepIndex < 0 ? 0 : stepIndex / (steps.length - 1);
  const isLive = ACTIVE.includes(order.status);
  // estimatedAt equals placedAt until a real ETA exists, so ignore it while pending.
  const etaTarget = order.deliveryEta ?? order.pickupEta ?? (order.status !== "PENDING" ? order.estimatedAt : null);
  const targetMs = etaTarget ? new Date(etaTarget).getTime() : null;

  return (
    <div className="bg-cream">
      <div className="container-x max-w-5xl py-8 sm:py-12">
        <Link href="/order" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-ink-900">
          <ArrowLeft className="h-4 w-4" /> Back to restaurants
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-bold text-ink-900">Track your order</h1>
              <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide", STATUS_TONE[order.status] ?? "bg-ink-100 text-ink-700")}>
                {order.statusLabel ?? order.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-600">
              <span className="font-mono font-semibold text-ink-800">{order.id}</span> · {order.restaurantName} · {order.itemCount}{" "}
              {order.itemCount === 1 ? "item" : "items"} · {formatNepaliRupees(order.total)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {updatedAt && (
              <span className="flex items-center gap-1.5 text-xs text-ink-500">
                <RefreshCw className={cn("h-3.5 w-3.5", isLive && "animate-spin [animation-duration:3s]")} />
                Updated {timeAgo(new Date(updatedAt).toISOString())}
              </span>
            )}
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3 text-xs font-semibold text-ink-700 hover:bg-ink-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="overflow-hidden rounded-3xl border border-ink-100 bg-white p-4 shadow-card sm:p-5">
            <RouteMap progress={progress} live={isLive} status={order.status} />

            <div className="mt-5 rounded-2xl border border-ink-100 bg-cream/60 px-4 py-3">
              {cancelled ? (
                <div className="flex items-start gap-3">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                  <div>
                    <p className="text-sm font-bold text-ink-900">This order was {order.status.toLowerCase()}.</p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      Any wallet payment is refunded automatically. Start a new order any time.
                    </p>
                  </div>
                </div>
              ) : delivered ? (
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                  <div>
                    <p className="text-sm font-bold text-ink-900">Delivered — enjoy your meal!</p>
                    <p className="mt-0.5 text-xs text-ink-500">Rate the food or reorder it in one tap below.</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                    <div>
                      <p className="text-sm font-bold text-ink-900">
                        {order.status === "PENDING" ? "Waiting for the restaurant to confirm…" : steps[Math.max(0, stepIndex)]?.label}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        {targetMs
                          ? `Estimated arrival in ${formatCountdown(targetMs, now)}`
                          : "The restaurant will share an ETA shortly."}
                      </p>
                    </div>
                  </div>
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                </div>
              )}
            </div>

            <ol className="mt-5 space-y-0.5">
              {steps.map((step, i) => {
                const done = i <= stepIndex;
                const current = i === stepIndex && isLive;
                const Icon = step.icon;
                return (
                  <li key={step.key} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors",
                          done ? "border-brand-700 bg-brand-700 text-white" : "border-ink-200 bg-white text-ink-400",
                          current && "ring-4 ring-brand-100",
                        )}
                      >
                        {done ? <Icon className="h-4 w-4" /> : <span>{i + 1}</span>}
                      </span>
                      {i < steps.length - 1 && <span className={cn("my-0.5 w-0.5 flex-1", i < stepIndex ? "bg-brand-400" : "bg-ink-200")} style={{ minHeight: 14 }} />}
                    </div>
                    <div className={cn("pb-3 pl-0.5", current && "text-brand-800")}>
                      <p className={cn("text-sm font-semibold", done ? "text-ink-900" : "text-ink-500")}>
                        {step.label}
                        {current && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">Now</span>}
                      </p>
                      <p className="text-xs text-ink-500">{step.hint}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-ink-900">Order summary</h2>
                <Badge tone="neutral">{order.orderType.replace(/_/g, " ")}</Badge>
              </div>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Restaurant</dt>
                  <dd className="text-right font-semibold text-ink-900">{order.restaurantName}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Items</dt>
                  <dd className="font-semibold text-ink-900">{order.itemCount}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">Placed</dt>
                  <dd className="font-semibold text-ink-900">{new Date(order.placedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</dd>
                </div>
                <div className="flex justify-between gap-3 border-t border-ink-100 pt-2.5">
                  <dt className="font-semibold text-ink-700">Total</dt>
                  <dd className="font-display text-lg font-bold text-ink-900">{formatNepaliRupees(order.total)}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-col gap-2">
                {order.restaurantId && (
                  <Button href={`/order?restaurant=${encodeURIComponent(order.restaurantId)}`} size="sm">
                    Order again <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
                <Button href="/dashboard/customer" size="sm" variant="outline">
                  Open my orders
                </Button>
              </div>
            </div>

            <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-card">
              <h2 className="font-display text-base font-bold text-ink-900">Need a hand?</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-500">
                This is a live demo: move the order through the kitchen and rider dashboards to watch this page update.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <Button href="/login" size="sm" variant="outline">
                  Open demo dashboards
                </Button>
                <Button href="/contact" size="sm" variant="ghost">
                  Contact support
                </Button>
              </div>
              {isLive && <p className="mt-3 rounded-lg bg-ink-50 px-3 py-2 text-[11px] text-ink-500">Auto-refreshing every 8 seconds.</p>}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
