"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X, ArrowRight, Salad, LogOut, Wallet, Heart, LayoutDashboard, Search, Star, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { getMe, logout, readClientSession, ROLE_HOME } from "@/lib/api/client";
import type { Role, User } from "@/lib/types";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/order", label: "Order Food" },
  { href: "/customers", label: "For Customers" },
  { href: "/restaurants", label: "For Restaurants" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
];

const MORE = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/riders", label: "For Riders" },
  { href: "/corporate", label: "Corporate" },
  { href: "/features", label: "Features" },
  { href: "/about", label: "About" },
];

const QUICK = [
  { href: "/register/restaurant", title: "Grow Your Restaurant", desc: "Get on Foodailo and reach more guests." },
  { href: "/riders", title: "Become a Rider", desc: "Deliver food and earn on your schedule." },
  { href: "/pricing", title: "Start Free Trial", desc: "14 days, no card needed." },
];

const LIVE_KEY = "fa_live_order";

type RestSearch = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  cuisine: string;
  city: string;
  area: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  imageHue: string;
};

type LiveOrder = {
  id: string;
  status: string;
  statusLabel: string;
  restaurantName: string;
  orderType: string;
  estimatedAt: string | null;
  deliveryEta: string | null;
  deliveredAt: string | null;
};

const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"];

const ROLE_LABEL: Record<string, string> = {
  CUSTOMER: "Customer",
  RESTAURANT_OWNER: "Restaurant Owner",
  RESTAURANT_MANAGER: "Manager",
  RESTAURANT_STAFF: "Staff",
  RIDER: "Delivery Partner",
  CORPORATE_ADMIN: "Corporate Admin",
  CORPORATE_EMPLOYEE: "Corporate Employee",
  FOODAILO_ADMIN: "Foodailo Admin",
  SUPER_ADMIN: "Super Admin",
};

function isActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function firstName(name: string) {
  return (name.trim().split(/\s+/)[0] ?? "there").slice(0, 12);
}

function AvatarBubble({ me, color }: { me: User; color: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ring-2 ring-white" style={{ backgroundColor: color }}>
      {firstName(me.name).charAt(0).toUpperCase()}
    </span>
  );
}

export function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [ddOpen, setDdOpen] = React.useState(false);
  const [meOpen, setMeOpen] = React.useState(false);
  const ddRef = React.useRef<HTMLDivElement>(null);
  const meRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLDivElement>(null);
  const [me, setMe] = React.useState<User | null>(null);
  const [live, setLive] = React.useState<{ id: string; order: LiveOrder | null } | null>(null);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [restaurants, setRestaurants] = React.useState<RestSearch[]>([]);

  React.useEffect(() => {
    setMe(readClientSession());
    getMe()
      .then((u) => {
        setMe(u);
        if (u) {
          try {
            window.localStorage.setItem("fa_client_session", JSON.stringify(u));
          } catch {
            /* noop */
          }
        }
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "fa_client_session") setMe(e.newValue ? (JSON.parse(e.newValue) as User) : null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ddRef.current && !ddRef.current.contains(e.target as Node)) setDdOpen(false);
      if (meRef.current && !meRef.current.contains(e.target as Node)) setMeOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDdOpen(false);
        setMeOpen(false);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  React.useEffect(() => {
    setMobileOpen(false);
    setDdOpen(false);
    setMeOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!searchOpen || restaurants.length) return;
    fetch("/api/public/home")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const list = (d?.data?.restaurants ?? []) as RestSearch[];
        if (list.length) setRestaurants(list);
      })
      .catch(() => {});
  }, [searchOpen, restaurants.length]);

  const results = restaurants.filter((r) => {
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return [r.name, r.cuisine, r.area, r.city, r.tagline ?? ""].join(" ").toLowerCase().includes(t);
  });

  React.useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const stored = (() => {
      try {
        const raw = window.localStorage.getItem(LIVE_KEY);
        return raw ? (JSON.parse(raw) as { id: string }) : null;
      } catch {
        return null;
      }
    })();
    if (!stored) return;
    const tick = async () => {
      try {
        const res = await fetch(`/api/orders/lookup?id=${encodeURIComponent(stored.id)}`);
        if (!res.ok) {
          // Order no longer exists (e.g. demo store reset) — drop the stale strip.
          try {
            window.localStorage.removeItem(LIVE_KEY);
          } catch {
            /* noop */
          }
          if (alive) setLive(null);
          return;
        }
        const data = (await res.json()) as { data?: { order: LiveOrder } };
        if (!alive || !data.data) return;
        const order = data.data.order;
        setLive({ id: stored.id, order });
        if (ACTIVE_STATUSES.includes(order.status)) {
          timer = setTimeout(tick, 12000);
        } else if (order.status === "DELIVERED") {
          timer = setTimeout(() => {
            try {
              window.localStorage.removeItem(LIVE_KEY);
            } catch {
              /* noop */
            }
            if (alive) setLive(null);
          }, 20000);
        } else {
          try {
            window.localStorage.removeItem(LIVE_KEY);
          } catch {
            /* noop */
          }
          if (alive) setLive(null);
        }
      } catch {
        if (alive) setLive(null);
      }
    };
    tick();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const signOut = async () => {
    try {
      await logout();
    } catch {
      /* noop */
    }
    try {
      window.localStorage.removeItem("fa_client_session");
    } catch {
      /* noop */
    }
    setMe(null);
    window.location.reload();
  };

  const liveOrder = live?.order;
  const avatarColor = me?.avatarColor || "#f97316";
  const dashboardHref = me ? ROLE_HOME[me.role as Role] : null;

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100/70 bg-white/85 backdrop-blur-lg">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-0.5 xl:flex">
          {NAV.map((item) => {
            const active = isActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="relative" ref={ddRef}>
            <button
              onClick={() => setDdOpen((v) => !v)}
              aria-expanded={ddOpen}
              aria-haspopup="true"
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900",
                ddOpen && "bg-ink-50 text-ink-900",
              )}
            >
              More
              <ChevronDown className={cn("h-4 w-4 transition-transform", ddOpen && "rotate-180")} />
            </button>
            {ddOpen && (
              <div className="absolute left-0 mt-2 w-56 overflow-hidden rounded-2xl border border-ink-100 bg-white p-2 shadow-2xl animate-fade-up">
                {MORE.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors hover:bg-cream",
                      isActive(m.href, pathname) ? "text-brand-700" : "text-ink-700",
                    )}
                  >
                    {m.label}
                    <ArrowRight className="h-3.5 w-3.5 text-ink-300" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-1.5">
          {/* Search */}
          <div className="relative" ref={searchRef}>
            <button
              onClick={() => setSearchOpen((v) => !v)}
              aria-expanded={searchOpen}
              aria-haspopup="true"
              aria-label="Search restaurants"
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 transition-colors hover:bg-ink-100 hover:text-brand-700",
                searchOpen && "bg-brand-50 text-brand-700",
              )}
            >
              <Search className="h-5 w-5" />
            </button>
            {searchOpen && (
              <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-2xl animate-fade-up sm:w-96">
                <div className="flex items-center gap-2 border-b border-ink-100 px-3 py-2.5">
                  <Search className="h-4 w-4 shrink-0 text-ink-400" />
                  <input
                    autoFocus
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search restaurants, cuisines, areas…"
                    className="w-full bg-transparent text-sm font-medium text-ink-900 outline-none placeholder:text-ink-400"
                  />
                  {q && (
                    <button onClick={() => setQ("")} aria-label="Clear search" className="rounded p-0.5 text-ink-400 hover:text-ink-700">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="max-h-[60vh] overflow-y-auto p-1.5">
                  {results.map((r) => (
                    <Link
                      key={r.id}
                      href={`/restaurant/${r.slug}`}
                      className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-cream"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                        style={{ backgroundColor: r.imageHue || "#f97316" }}
                      >
                        {r.name.charAt(0)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-900">{r.name}</span>
                        <span className="block truncate text-xs text-ink-400">
                          {r.cuisine} · {r.area}, {r.city}
                        </span>
                      </span>
                      {r.rating ? (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-bold text-success">
                          <Star className="h-3 w-3 fill-current" /> {r.rating}
                        </span>
                      ) : null}
                    </Link>
                  ))}
                  {results.length === 0 && (
                    <p className="px-3 py-6 text-center text-sm text-ink-400">
                      No matches for “{q}”. Try “momo”, “pizza” or an area.
                    </p>
                  )}
                </div>
                <div className="border-t border-ink-100 p-1.5">
                  <Link href="/order" className="flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100">
                    Browse all restaurants & order online
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Account hub (desktop) */}
          <div className="hidden items-center gap-1.5 xl:flex">
            {me ? (
            <div className="relative" ref={meRef}>
              <button
                onClick={() => setMeOpen((v) => !v)}
                aria-expanded={meOpen}
                aria-haspopup="true"
                className={cn(
                  "flex items-center gap-2.5 rounded-xl p-1.5 pr-2.5 transition-colors hover:bg-ink-50",
                  meOpen && "bg-ink-50",
                )}
              >
                <AvatarBubble me={me} color={avatarColor} />
                <span className="text-left leading-tight">
                  <span className="block text-xs font-bold text-ink-900">Hi, {firstName(me.name)}</span>
                  <span className="block text-[11px] font-medium text-ink-400">{ROLE_LABEL[me.role] ?? "Member"}</span>
                </span>
                <ChevronDown className={cn("h-4 w-4 text-ink-400 transition-transform", meOpen && "rotate-180")} />
              </button>
              {meOpen && (
                <div className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-ink-100 bg-white p-2 shadow-2xl animate-fade-up">
                  <div className="border-b border-ink-100 px-3 pb-2.5 pt-1.5">
                    <p className="text-sm font-bold text-ink-900">{me.name}</p>
                    <p className="truncate text-xs text-ink-400">{me.phone}</p>
                  </div>
                  <div className="pt-1.5">
                    <Link href="/order" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-800 transition-colors hover:bg-cream">
                      <Salad className="h-4 w-4 text-brand-600" /> Order Food
                    </Link>
                    <Link href={dashboardHref ?? "/dashboard/customer"} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-800 transition-colors hover:bg-cream">
                      <ClipboardListIcon className="h-4 w-4 text-brand-600" /> My Orders
                    </Link>
                    <Link href="/customers#rewards" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-800 transition-colors hover:bg-cream">
                      <Wallet className="h-4 w-4 text-brand-600" /> Foodailo Wallet
                    </Link>
                    <Link href="/order?favorites=1" className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-800 transition-colors hover:bg-cream">
                      <Heart className="h-4 w-4 text-brand-600" /> Favourites
                    </Link>
                    {dashboardHref && (
                      <Link href={dashboardHref} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50">
                        <LayoutDashboard className="h-4 w-4 text-brand-600" /> Open {ROLE_LABEL[me.role] ?? ""} dashboard
                      </Link>
                    )}
                    <button onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-red-50">
                      <LogOut className="h-4 w-4" /> Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <Link href="/login" className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900">
                Login
              </Link>
              <Link href="/login?mode=signup" className="group inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-ink-800 to-ink-900 px-5 text-sm font-bold text-white shadow-lg shadow-ink-900/25 ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-ink-900/30">
                <Sparkles className="h-4 w-4 text-brand-400 transition-transform group-hover:rotate-12" />
                Sign Up Free
              </Link>
            </div>
          )}
          </div>
        </div>

        <button
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-700 transition-colors hover:bg-ink-100 xl:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-ink-100 bg-white px-4 pb-6 pt-2 xl:hidden animate-fade-up">
          <nav className="flex flex-col gap-0.5">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(item.href, pathname) ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-cream",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <details className="group mt-1 open:pb-1">
            <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700">
              More
              <ChevronDown className="h-4 w-4 text-ink-400 transition-transform group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-0.5 pt-1">
              {MORE.map((m) => (
                <Link key={m.href} href={m.href} className={cn("rounded-xl px-3 py-2 pl-5 text-sm font-medium", isActive(m.href, pathname) ? "text-brand-700" : "text-ink-600 hover:text-brand-700")}>
                  {m.label}
                </Link>
              ))}
            </div>
          </details>
          <div className="mt-3 grid gap-2 border-t border-ink-100 pt-3">
            {me && (
              <div className="flex items-center gap-3 rounded-xl bg-brand-50 px-3 py-2.5">
                <AvatarBubble me={me} color={avatarColor} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-brand-800">Hi, {firstName(me.name)}</span>
                  <span className="block truncate text-xs text-brand-600/70">{me.phone}</span>
                </span>
              </div>
            )}
            {me && dashboardHref && (
              <Link href={dashboardHref} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink-900 text-sm font-bold text-white shadow-lg shadow-ink-900/20">
                Open dashboard <ArrowRight className="h-4 w-4 text-brand-400" />
              </Link>
            )}
            <Link href={me ? "/login" : "/login?mode=signup"} className={cn(
                "inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-bold transition-all",
                me
                  ? "border border-ink-200 text-ink-800 hover:border-brand-300 hover:bg-cream"
                  : "bg-gradient-to-r from-ink-800 to-ink-900 text-white shadow-lg shadow-ink-900/20",
              )}>
              {me ? (
                "Switch account"
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-brand-400" /> Sign Up Free
                </>
              )}
            </Link>
            {QUICK.map((q) => (
              <Link key={q.href} href={q.href} className="group flex items-center justify-between rounded-xl bg-brand-50 px-3 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100">
                <span>
                  <span className="block">{q.title}</span>
                  <span className="block text-xs font-normal text-brand-600/70">{q.desc}</span>
                </span>
                <ArrowRight className="h-4 w-4 text-brand-400" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {liveOrder && (
        <Link href={`/track/${encodeURIComponent(liveOrder.id)}`} className="flex h-11 items-center border-t border-brand-100 bg-gradient-to-r from-brand-600 to-brand-500 px-4 text-sm font-medium text-white">
          <span className="container-x flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              {ACTIVE_STATUSES.includes(liveOrder.status) ? (
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
                </span>
              ) : (
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-green-300" />
              )}
              <span className="truncate">
                <span className="font-semibold">{liveOrder.restaurantName}</span>
                {" · "}
                {liveOrder.statusLabel}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-white/90">
              Track <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </span>
        </Link>
      )}
    </header>
  );
}

function ClipboardListIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" />
    </svg>
  );
}