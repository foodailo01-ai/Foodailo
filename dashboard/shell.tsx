"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/misc";
import { Avatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { clearClientSession, logout as apiLogout, readClientSession } from "@/lib/api/client";
import { apiFetch } from "@/lib/api/client";
import { timeAgo } from "@/lib/utils";
import type { Role } from "@/lib/types";
import { Home, LogOut, LayoutDashboard, ChevronLeft, ChevronDown, Bell, CheckCheck, MoreHorizontal, X } from "lucide-react";

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  children?: NavItem[];
  landing?: string;
}

const ROLE_LABEL: Record<Role, string> = {
  CUSTOMER: "Customer",
  RESTAURANT_OWNER: "Restaurant Owner",
  RESTAURANT_MANAGER: "Restaurant Manager",
  RESTAURANT_STAFF: "Restaurant Staff",
  RIDER: "Rider",
  CORPORATE_ADMIN: "Corporate Admin",
  CORPORATE_EMPLOYEE: "Corporate Employee",
  FOODAILO_ADMIN: "Foodailo Admin",
  SUPER_ADMIN: "Super Admin",
};

export function NotificationsBell() {
  // Read the local session after mount so server and client render the same tree.
  const [userId, setUserId] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [notifs, setNotifs] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    setUserId(readClientSession()?.id ?? null);
  }, []);

  const load = React.useCallback(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    apiFetch<{ notifications: any[] }>(`notifications?userId=${userId}`)
      .then((d) => setNotifs(d.notifications))
      .catch(() => setNotifs([]))
      .finally(() => setLoading(false));
  }, [userId]);

  React.useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("foodailo:refresh", onRefresh);
    return () => window.removeEventListener("foodailo:refresh", onRefresh);
  }, [load]);

  if (!userId) return null;
  const unread = notifs.filter((n) => !n.read).length;

  const markAll = async () => {
    const ids = notifs.filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    await apiFetch("notifications/read", { method: "POST", body: JSON.stringify({ ids }) }).catch(() => ({}));
    load();
  };
  const markOne = async (id: string) => {
    await apiFetch("notifications/read", { method: "POST", body: JSON.stringify({ ids: [id] }) }).catch(() => ({}));
    load();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-xl p-2 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-danger px-1 py-px text-center text-[10px] font-bold leading-4 text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-ink-100 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
              <p className="text-sm font-bold text-ink-900">Notifications</p>
              {unread > 0 && (
                <button onClick={markAll} className="flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-800">
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto p-1.5">
              {loading && <p className="px-3 py-6 text-center text-xs text-ink-400">Loading…</p>}
              {!loading && notifs.length === 0 && <p className="px-3 py-6 text-center text-xs text-ink-400">No notifications.</p>}
              {notifs.slice(0, 8).map((n) => (
                <button
                  key={n.id}
                  onClick={() => markOne(n.id)}
                  className={`w-full rounded-xl px-3 py-2 text-left transition hover:bg-ink-50 ${!n.read ? "bg-brand-50/60" : ""}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-ink-900">{n.title}</p>
                    <span className="shrink-0 text-[10px] text-ink-400">{timeAgo(n.at)}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">{n.body}</p>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function DashboardShell({
  nav,
  section,
  onSection,
  role,
  header,
  children,
}: {
  nav: NavItem[];
  section: string;
  onSection: (id: string) => void;
  role: Role;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [user, setUser] = React.useState<ReturnType<typeof readClientSession>>(null);
  const [exiting, setExiting] = React.useState(false);

  React.useEffect(() => {
    setUser(readClientSession());
  }, []);

  React.useEffect(() => {
    const mqMobile = window.matchMedia("(max-width: 767px)");
    const mqTablet = window.matchMedia("(min-width: 768px) and (max-width: 1023px)");
    const apply = () => setCollapsed(mqTablet.matches && !mqMobile.matches);
    apply();
    mqMobile.addEventListener("change", apply);
    mqTablet.addEventListener("change", apply);
    return () => {
      mqMobile.removeEventListener("change", apply);
      mqTablet.removeEventListener("change", apply);
    };
  }, []);

  const childParent = React.useMemo(() => {
    const map: Record<string, string> = {};
    for (const n of nav) {
      if (n.landing) map[n.landing] = n.id;
      for (const c of n.children ?? []) map[c.id] = n.id;
    }
    return map;
  }, [nav]);
  const parentOfActive = childParent[section] ?? nav.find((n) => n.landing === section)?.id;
  const [open, setOpen] = React.useState<Record<string, boolean>>(() => (parentOfActive ? { [parentOfActive]: true } : {}));
  React.useEffect(() => {
    if (parentOfActive) setOpen((o) => (o[parentOfActive] ? o : { ...o, [parentOfActive]: true }));
  }, [parentOfActive]);

  const exit = async () => {
    if (exiting) return;
    setExiting(true);
    try {
      await apiLogout().catch(() => null);
    } finally {
      clearClientSession();
      setUser(null);
      router.push("/login");
    }
  };

  const displayRole = user?.role ?? role;

  return (
    <div className="flex min-h-screen bg-[#F7F5F4]">
      <a href="#dashboard-main" className="skip-link">
        Skip to dashboard content
      </a>
      {/* Sidebar */}
      <aside
        className={cn(
          "sticky top-0 z-30 hidden h-screen flex-col border-r border-ink-100 bg-white transition-all duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-60",
        )}
      >
        <div className={cn("flex h-16 items-center gap-2 border-b border-ink-100 px-4", collapsed && "justify-center px-0")}>
          {!collapsed && <Logo size="sm" />}
          {collapsed && <span className="font-display text-xl font-black text-brand-600">F.</span>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="ml-auto hidden rounded-lg p-1.5 text-ink-400 hover:bg-ink-100 md:block"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
          </button>
        </div>

        <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {!nav.some((n) => n.id === "overview" || (n.children ?? []).some((c) => c.id === "overview")) && (
            <button
              onClick={() => onSection("overview")}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                section === "overview" ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
                collapsed && "justify-center px-0",
              )}
              title="Overview"
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              {!collapsed && "Overview"}
            </button>
          )}
          {nav.map((n) =>
            n.children?.length ? (
              <div key={n.id}>
                <button
                  onClick={() => {
                    const next = !open[n.id];
                    setOpen((o) => ({ ...o, [n.id]: next }));
                    if (next && n.landing) onSection(n.landing);
                  }}
                  title={n.label}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    open[n.id] || section === n.id || section === n.landing || (n.children ?? []).some((c) => c.id === section)
                      ? "bg-ink-50 font-semibold text-ink-900"
                      : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <span className="shrink-0">{n.icon}</span>
                  {!collapsed && <span className="flex-1 truncate text-left">{n.label}</span>}
                  {!collapsed && (
                    <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-ink-300 transition-transform", open[n.id] && "rotate-180")} />
                  )}
                </button>
                {open[n.id] && (
                  <div className={cn("space-y-0.5", collapsed ? "" : "ml-3 border-l border-ink-100 pl-2")}>
                    {n.children.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => onSection(c.id)}
                        title={c.label}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                          section === c.id ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
                          collapsed && "justify-center px-0",
                        )}
                      >
                        {c.icon}
                        {!collapsed && <span className="truncate">{c.label}</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <button
                key={n.id}
                onClick={() => onSection(n.id)}
                title={n.label}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  section === n.id ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900",
                  collapsed && "justify-center px-0",
                )}
              >
                <span className="shrink-0">{n.icon}</span>
                {!collapsed && <span className="truncate">{n.label}</span>}
              </button>
            ),
          )}
        </nav>

        <div className="border-t border-ink-100 p-3">
          <Link
            href="/"
            className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-500 hover:bg-ink-50 hover:text-ink-900", collapsed && "justify-center px-0")}
          >
            <Home className="h-4 w-4" />
            {!collapsed && "Back to site"}
          </Link>
          <button
            onClick={exit}
            disabled={exiting}
            className={cn(
              "mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-red-50",
              collapsed && "justify-center px-0",
            )}
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && (exiting ? "Exiting…" : "Exit demo")}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-ink-100 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="min-w-0">{header}</div>
          <div className="flex items-center gap-3">
            <button
              onClick={exit}
              disabled={exiting}
              title="Exit demo"
              className="rounded-xl p-2 text-ink-500 hover:bg-ink-100 hover:text-danger md:hidden"
            >
              <LogOut className="h-5 w-5" />
            </button>
            <NotificationsBell />
            <Badge tone="brand" className="hidden sm:inline-flex">Demo session</Badge>
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="text-right">
                <p className="text-sm font-semibold leading-tight text-ink-900">{user?.name ?? "Demo User"}</p>
                <p className="text-xs leading-tight text-ink-400">{ROLE_LABEL[displayRole]}</p>
              </div>
              <Avatar name={user?.name ?? "Demo User"} color={user?.avatarColor} />
            </div>
          </div>
        </header>
        <main id="dashboard-main" className="min-w-0 px-4 pb-28 pt-6 sm:px-6 lg:px-8 md:pb-6">{children}</main>
        <footer className="mt-auto hidden px-6 py-4 text-center text-xs text-ink-400 md:block">
          Foodailo dashboard — all data is generated demo data on an in-memory mock backend. Marked{" "}
          <Badge tone="brand" className="align-middle">demo</Badge> end-to-end.
        </footer>
      </div>
      <MobileNav nav={nav} section={section} onSection={onSection} />
    </div>
  );
}

function MobileNav({
  nav,
  section,
  onSection,
}: {
  nav: NavItem[];
  section: string;
  onSection: (id: string) => void;
}) {
  const [sheet, setSheet] = React.useState(false);
  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  const primary = nav.slice(0, 4);
  const go = (n: NavItem) => onSection(n.landing ?? n.children?.[0]?.id ?? n.id);

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-ink-100 bg-white/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {primary.map((n) => {
          const active = section === n.id || (n.children ?? []).some((c) => c.id === section);
          return (
            <button
              key={n.id}
              title={n.label}
              onClick={() => go(n)}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold",
                active ? "text-brand-700" : "text-ink-500 hover:text-ink-900",
              )}
            >
              <span className="scale-110">{n.icon}</span>
              <span className="truncate">{n.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setSheet(true)}
          title="All sections"
          className="flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10px] font-semibold text-ink-500 hover:text-ink-900"
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-ink-900/40" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-2xl border-t border-ink-100 bg-white p-3 shadow-card" style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)" }}>
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-sm font-bold text-ink-900">All sections</p>
              <button onClick={() => setSheet(false)} className="rounded-full p-2 text-ink-400 hover:bg-ink-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              {nav.map((n) =>
                n.children?.length ? (
                  <div key={n.id}>
                    <button
                      onClick={() => setOpen((o) => ({ ...o, [n.id]: !o[n.id] }))}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-ink-800"
                    >
                      {n.icon}
                      {n.label}
                      <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 text-ink-300 transition-transform", open[n.id] && "rotate-180")} />
                    </button>
                    {open[n.id] && (
                      <div className="ml-3 space-y-0.5 border-l border-ink-100 pl-2">
                        {n.children.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              onSection(c.id);
                              setSheet(false);
                            }}
                            className={cn(
                              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium",
                              section === c.id ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50",
                            )}
                          >
                            {c.icon}
                            {c.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    key={n.id}
                    onClick={() => {
                      onSection(n.id);
                      setSheet(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium",
                      section === n.id ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50",
                    )}
                  >
                    {n.icon}
                    {n.label}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}