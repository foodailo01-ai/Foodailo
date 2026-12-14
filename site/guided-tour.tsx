"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Compass,
  LayoutDashboard,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SEEN_KEY = "fa_tour_seen_v1";
const LIVE_KEY = "fa_live_order";

type TourStep = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  bullets: string[];
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
};

const STEPS: TourStep[] = [
  {
    icon: Compass,
    title: "Welcome to the Foodailo demo",
    body: "One platform for every side of food. Take the 60-second tour, or jump straight in.",
    bullets: [
      "Customers browse, order and track deliveries.",
      "Restaurants run POS, kitchen, menu, staff and finance.",
      "Riders and Foodailo admins get dedicated workspaces.",
    ],
  },
  {
    icon: ShoppingBag,
    title: "Order food in under a minute",
    body: "The marketplace is fully interactive — search restaurants, customise dishes, and check out with a saved address.",
    bullets: [
      "Save home and office addresses for faster checkout.",
      "Tap the heart to keep favourite restaurants handy.",
      "Reorder a past meal from the “Order again” row.",
    ],
    primary: { label: "Browse restaurants", href: "/order" },
  },
  {
    icon: Bike,
    title: "Track every delivery live",
    body: "After placing an order, follow it from kitchen confirmation to rider pickup and doorstep delivery.",
    bullets: [
      "A live route map, ETA countdown and status timeline.",
      "Watch it update while the restaurant and rider move the order.",
      "Share the link — tracking works without logging in.",
    ],
    primary: { label: "See live tracking", href: "/order" },
  },
  {
    icon: LayoutDashboard,
    title: "Explore every workspace",
    body: "Eight one-click demo personas cover the whole ecosystem — no password required.",
    bullets: [
      "Customer, restaurant owner, manager, cook and cashier.",
      "Rider, corporate admin and Foodailo admin consoles.",
      "Realistic mock data is already loaded in every view.",
    ],
    primary: { label: "Choose a demo role", href: "/login" },
  },
  {
    icon: Sparkles,
    title: "You're ready to explore",
    body: "That's the tour. Open the demo tour button in the corner any time to replay it.",
    bullets: [
      "Demo accounts accept any password.",
      "Mock data resets when the dev server restarts.",
    ],
    primary: { label: "Start ordering", href: "/order" },
    secondary: { label: "Try a dashboard", href: "/login" },
  },
];

function readLiveOrderHref() {
  try {
    const raw = window.localStorage.getItem(LIVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { id?: string };
    return parsed?.id ? `/track/${encodeURIComponent(parsed.id)}` : null;
  } catch {
    return null;
  }
}

export function GuidedTour() {
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [step, setStep] = React.useState(0);
  const [liveHref, setLiveHref] = React.useState<string | null>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const previousFocus = React.useRef<Element | null>(null);

  const hidden =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/track") ||
    pathname.startsWith("/api");

  React.useEffect(() => {
    setMounted(true);
    let seen = false;
    try {
      seen = window.localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      /* storage blocked */
    }
    if (seen || pathname !== "/") return;
    const t = setTimeout(() => {
      setLiveHref(readLiveOrderHref());
      setOpen(true);
    }, 1400);
    return () => clearTimeout(t);
  }, [pathname]);

  const markSeen = React.useCallback(() => {
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* noop */
    }
  }, []);

  const close = React.useCallback(() => {
    setOpen(false);
    markSeen();
  }, [markSeen]);

  const start = React.useCallback(() => {
    setLiveHref(readLiveOrderHref());
    setStep(0);
    setOpen(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement;
    document.body.style.overflow = "hidden";
    const node = dialogRef.current;
    const focusables = () =>
      Array.from(
        node?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null);

    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "ArrowRight") {
        setStep((s) => Math.min(STEPS.length - 1, s + 1));
        return;
      }
      if (e.key === "ArrowLeft") {
        setStep((s) => Math.max(0, s - 1));
        return;
      }
      if (e.key === "Tab") {
        const list = focusables();
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      if (previousFocus.current instanceof HTMLElement) previousFocus.current.focus();
    };
  }, [open, close]);

  if (!mounted || hidden) return null;

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;
  const primaryHref = step === 2 && liveHref ? liveHref : current.primary?.href;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={start}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white/95 px-4 py-2.5 text-xs font-bold text-ink-800 shadow-lg shadow-ink-900/10 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:text-brand-800 sm:bottom-5 sm:left-5"
          aria-label="Open the 60-second demo tour"
        >
          <Sparkles className="h-4 w-4 text-brand-700" />
          Demo tour
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-900/55 backdrop-blur-sm" onClick={close} />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-title"
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl animate-fade-up"
          >
            <div className="relative overflow-hidden bg-ink-900 px-6 pb-8 pt-6 text-white">
              <div className="pointer-events-none absolute inset-0">
                <div className="absolute -right-14 -top-20 h-56 w-56 rounded-full bg-brand-500/25 blur-3xl" />
                <div className="absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-brand-600/15 blur-3xl" />
              </div>
              <div className="relative flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-200">
                  <Sparkles className="h-3 w-3" /> Interactive demo tour
                </span>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close tour"
                  className="rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative mt-5 flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-brand-200 ring-1 ring-white/10">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="tour-title" className="font-display text-xl font-bold leading-snug">
                    {current.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-300">{current.body}</p>
                </div>
              </div>

              <div className="relative mt-5 flex items-center gap-1.5">
                {STEPS.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setStep(i)}
                    aria-label={`Go to step ${i + 1}: ${s.title}`}
                    aria-current={i === step ? "step" : undefined}
                    className={cn("h-1.5 rounded-full transition-all", i === step ? "w-7 bg-brand-400" : "w-3 bg-white/20 hover:bg-white/40")}
                  />
                ))}
                <span className="ml-auto text-[11px] font-semibold text-ink-400">
                  {step + 1} / {STEPS.length}
                </span>
              </div>
            </div>

            <div className="px-6 py-5">
              <ul className="space-y-2.5">
                {current.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-ink-600">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                    {b}
                  </li>
                ))}
              </ul>

              {isLast && (
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  <Link
                    href={current.primary?.href ?? "/order"}
                    onClick={close}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-ink-900 px-4 text-sm font-bold text-white hover:bg-ink-800"
                  >
                    {current.primary?.label ?? "Start ordering"} <ArrowRight className="h-4 w-4 text-brand-400" />
                  </Link>
                  <Link
                    href={current.secondary?.href ?? "/login"}
                    onClick={close}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-ink-200 px-4 text-sm font-semibold text-ink-800 hover:border-brand-300 hover:bg-cream"
                  >
                    {current.secondary?.label ?? "Try a dashboard"}
                  </Link>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={close}
                  className="text-xs font-semibold text-ink-500 hover:text-ink-800"
                >
                  Skip tour
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                    disabled={step === 0}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 text-sm font-semibold text-ink-700 transition-colors hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back
                  </button>
                  {!isLast && (
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-800 px-4 text-sm font-bold text-white hover:bg-brand-900"
                    >
                      Next <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  {!isLast && primaryHref && (
                    <Link
                      href={primaryHref}
                      onClick={close}
                      className="hidden text-xs font-semibold text-brand-800 hover:underline sm:inline"
                    >
                      {step === 2 && liveHref ? "Open live order" : "Try it now"}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
