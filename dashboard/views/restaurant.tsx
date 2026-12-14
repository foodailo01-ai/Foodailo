"use client";

import * as React from "react";
import { apiFetch, readClientSession } from "@/lib/api/client";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/table";
import { Badge, Skeleton, Progress, RatingStars } from "@/components/ui/misc";
import { OrderStatusBadge, PaymentBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { comboBundlePrice, formatNepaliRupees, formatNumber, timeAgo } from "@/lib/utils";
import { foodCostStatus, foodCostHeadroom, marginPctFromFoodCost, priceForFoodCostTarget, type FoodCostStatus } from "@/lib/pricing";
import type { Role, RestaurantKind, RestaurantTier } from "@/lib/types";
import { RESTAURANT_KIND_LABEL, RESTAURANT_TIER_LABEL } from "@/lib/types";
import {
  Receipt, ClipboardList, Menu as MenuIcon, Boxes, Users, UserCog, Star, Wallet, QrCode,
  CookingPot, Calculator, ShoppingBasket, Megaphone, Bot, CalendarClock, Building, Clock,
  Utensils, Truck, Settings, BarChart as BarChartIcon, Shield, AlertTriangle, Trash2, Landmark,
  LayoutDashboard, BookOpen, TrendingUp, Folder, Combine, Sandwich, PackagePlus, Bell,
  GitCompareArrows, Sparkles, BrainCircuit, Plus, Power, Pencil, UserRound, Handshake, Search
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { SearchInput } from "@/components/ui/forms";
import { QrOrderSection } from "@/components/dashboard/views/restaurant-qr";
import { Overview } from "@/components/dashboard/views/restaurant-overview";
import { KitchenDisplay } from "@/components/dashboard/views/kitchen-display";
import { FoodCostSection, FoodCostTargetControl, FoodCostStatusChip } from "@/components/dashboard/views/restaurant-food-cost";
import { PurchasingSection } from "@/components/dashboard/views/restaurant-purchasing";
import { MarketingSection } from "@/components/dashboard/views/restaurant-marketing";
import { AssistantSection } from "@/components/dashboard/views/restaurant-assistant";
import { ReservationsSection } from "@/components/dashboard/views/restaurant-reservations";
import { BranchesSection } from "@/components/dashboard/views/restaurant-branches";
import { StaffSchedulingSection } from "@/components/dashboard/views/restaurant-staff-scheduling";
import { TableManagementSection } from "@/components/dashboard/views/restaurant-tables";
import { CouponsSection } from "@/components/dashboard/views/restaurant-coupons";
import { DeliveryZonesSection } from "@/components/dashboard/views/restaurant-delivery-zones";
import { SettingsSection } from "@/components/dashboard/views/restaurant-settings";
import { AnalyticsSection } from "@/components/dashboard/views/restaurant-analytics";
import { MenuEngineeringSection } from "@/components/dashboard/views/restaurant-menu-engineering";
import { LoyaltySection } from "@/components/dashboard/views/restaurant-loyalty";
import { AuditLogSection } from "@/components/dashboard/views/restaurant-audit-log";
import { WastageSection } from "@/components/dashboard/views/restaurant-wastage";
import { SettlementsSection } from "@/components/dashboard/views/restaurant-settlements";
import { FinanceSection } from "@/components/dashboard/views/restaurant-finance";
import { NotificationsCenterSection } from "@/components/dashboard/views/restaurant-notifications";
import { ComplianceSection } from "@/components/dashboard/views/restaurant-compliance";
import { ExpensesSection } from "@/components/dashboard/views/restaurant-expenses";
import { StaffHubSection } from "@/components/dashboard/views/restaurant-staffhub";
import { MyStaffProfile } from "@/components/dashboard/views/restaurant-staff-me";
import { BranchCompareSection } from "@/components/dashboard/views/restaurant-branch-compare";
import { GrowthCenterSection } from "@/components/dashboard/views/restaurant-growth-center";
import { InsightEngineSection } from "@/components/dashboard/views/restaurant-insights";
import { PartnerAccountSection } from "@/components/dashboard/views/restaurant-partner-account";

const DOT = <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink-300" />;

const NAV: NavItem[] = [
  {
id: "dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    landing: "overview",
    children: [
      { id: "overview", label: "Overview", icon: DOT },
      { id: "reservations", label: "Reservations", icon: DOT },
      { id: "tables", label: "Tables", icon: DOT },
    ],
  },
  { id: "orders", label: "Orders", icon: <ClipboardList className="h-4 w-4" /> },
  {
    id: "menu",
    label: "Menu",
    icon: <MenuIcon className="h-4 w-4" />,
    children: [
      { id: "menu-categories", label: "Categories", icon: <Folder className="h-3.5 w-3.5 text-ink-400" /> },
      { id: "menu-products", label: "Products", icon: <Sandwich className="h-3.5 w-3.5 text-ink-400" /> },
      { id: "menu-addons", label: "Add-ons", icon: <PackagePlus className="h-3.5 w-3.5 text-ink-400" /> },
      { id: "menu-combos", label: "Combos", icon: <Combine className="h-3.5 w-3.5 text-ink-400" /> },
    ],
  },
  { id: "kitchen", label: "Kitchen", icon: <CookingPot className="h-4 w-4" /> },
  { id: "recipes", label: "Recipes", icon: <BookOpen className="h-4 w-4" /> },
  {
    id: "inventory",
    label: "Inventory",
    icon: <Boxes className="h-4 w-4" />,
    children: [
      { id: "inventory", label: "Stock levels", icon: DOT },
      { id: "wastage", label: "Wastage", icon: DOT },
      { id: "delivery-zones", label: "Delivery zones", icon: DOT },
    ],
  },
  { id: "purchasing", label: "Purchases", icon: <ShoppingBasket className="h-4 w-4" /> },
  { id: "customers", label: "Customers", icon: <Users className="h-4 w-4" /> },
  { id: "marketing", label: "Marketing", icon: <Megaphone className="h-4 w-4" /> },
  { id: "reviews", label: "Reviews", icon: <Star className="h-4 w-4" /> },
  {
    id: "staff-group",
    label: "Staff",
    icon: <UserCog className="h-4 w-4" />,
    children: [
      { id: "staff", label: "Team", icon: DOT },
      { id: "staff-scheduling", label: "Scheduling", icon: DOT },
    ],
  },
  {
    id: "finance-group",
    label: "Finance",
    icon: <Wallet className="h-4 w-4" />,
    children: [
      { id: "finance", label: "Finance", icon: DOT },
      { id: "expenses", label: "Expenses", icon: DOT },
      { id: "settlements", label: "Settlements", icon: DOT },
    ],
  },
  { id: "analytics", label: "Analytics", icon: <BarChartIcon className="h-4 w-4" /> },
  { id: "insights", label: "Business Insights", icon: <BrainCircuit className="h-4 w-4" /> },
  {
    id: "growth-center",
    label: "Growth Center",
    icon: <TrendingUp className="h-4 w-4" />,
    children: [
      { id: "growth", label: "Grow Your Restaurant", icon: <Sparkles className="h-3.5 w-3.5 text-brand-600" /> },
      { id: "menu-engineering", label: "Menu Engineering", icon: DOT },
      { id: "foodcost", label: "Food Cost", icon: DOT },
      { id: "coupons", label: "Coupons", icon: DOT },
      { id: "loyalty", label: "Loyalty", icon: DOT },
    ],
  },
  { id: "assistant", label: "AI Assistant", icon: <Bot className="h-4 w-4" /> },
  { id: "qr", label: "QR Ordering", icon: <QrCode className="h-4 w-4" /> },
  { id: "branches", label: "Branches", icon: <Building className="h-4 w-4" /> },
  { id: "compare", label: "Branch Comparison", icon: <GitCompareArrows className="h-4 w-4" /> },
  {
    id: "settings-group",
    label: "Settings",
    icon: <Settings className="h-4 w-4" />,
    children: [
      { id: "settings", label: "Settings", icon: DOT },
      { id: "partner", label: "Partner Account", icon: <Handshake className="h-3.5 w-3.5 text-brand-600" /> },
      { id: "compliance", label: "Compliance & Licenses", icon: <Shield className="h-3.5 w-3.5 text-ink-400" /> },
      { id: "notifications", label: "Notification Center", icon: DOT },
      { id: "audit", label: "Audit Log", icon: DOT },
    ],
  },
];

export function RestaurantDashboard({ role, params }: { role: Role; params: URLSearchParams }) {
  const [section, setSection] = React.useState(role === "RESTAURANT_STAFF" ? "me" : "overview");
  const [workspace, setWorkspace] = React.useState<null | {
    restaurant: { id: string; name: string; kind: string; tier: string; cap: { dineIn: boolean; takeaway: boolean; delivery: boolean; reservations: boolean; qrOrdering: boolean } };
    group: { id: string; name: string; restaurants: { id: string; name: string; kind: string }[] } | null;
    branches: { id: string; name: string }[];
  }>(null);
  const [overviewData, setOverviewData] = React.useState<any>(null);
  const [branch, setBranch] = React.useState(() => {
    const url = params.get("restaurantId");
    if (url) return url;
    const sess = readClientSession();
    if (sess?.restaurantId) return sess.restaurantId;
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("foodailo-branch");
      if (saved) return saved;
    }
    return "rst_1";
  });
  const [branches, setBranches] = React.useState<{ id: string; name: string }[]>([]);
  React.useEffect(() => {
    apiFetch<{ restaurants: { id: string; name: string }[] }>("market")
      .then((d) => setBranches(d.restaurants ?? []))
      .catch(() => {});
  }, []);
  React.useEffect(() => {
    apiFetch<{
      restaurant: { id: string; name: string; kind: string; tier: string; cap: { dineIn: boolean; takeaway: boolean; delivery: boolean; reservations: boolean; qrOrdering: boolean } };
      group: { id: string; name: string; restaurants: { id: string; name: string; kind: string }[] } | null;
      branches: { id: string; name: string }[];
    }>("restaurant/workspace")
      .then((d) => {
        setWorkspace(d);
        if (d.restaurant && d.restaurant.id !== branch && (!params.get("restaurantId") || d.restaurant.id === readClientSession()?.restaurantId)) {
          setBranch(d.restaurant.id);
          try {
            window.localStorage.setItem("foodailo-branch", d.restaurant.id);
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const switchBranch = (id: string) => {
    setBranch(id);
    setSection("overview");
    try {
      window.localStorage.setItem("foodailo-branch", id);
    } catch {
      /* ignore */
    }
    apiFetch<{
      restaurant: { id: string; name: string; kind: string; tier: string; cap: { dineIn: boolean; takeaway: boolean; delivery: boolean; reservations: boolean; qrOrdering: boolean } };
      group: { id: string; name: string; restaurants: { id: string; name: string; kind: string }[] } | null;
      branches: { id: string; name: string }[];
    }>(`restaurant/workspace?restaurantId=${id}`)
      .then((d) => setWorkspace(d))
      .catch(() => {});
  };
  const branchName = branches.find((b) => b.id === branch)?.name ?? branch;
  const { data: stats } = useFetch<{ kpis: any; stats: any; delivery: any }>(`restaurant/stats?restaurantId=${branch}`, `rst-stats-${branch}`);

  const kindLabel = workspace?.restaurant ? (RESTAURANT_KIND_LABEL[workspace.restaurant.kind as RestaurantKind] ?? workspace.restaurant.kind) : null;
  const cap = workspace?.restaurant?.cap;
  const isEmployee = role !== "RESTAURANT_OWNER";
  const venueList = isEmployee
    ? workspace?.restaurant
      ? [{ id: workspace.restaurant.id, name: workspace.restaurant.name }]
      : [{ id: branch, name: branchName }]
    : branches.length
      ? branches
      : [{ id: branch, name: branchName }];
  const hideNav = new Set<string>();
  if (cap) {
    if (!cap.dineIn || !cap.reservations) hideNav.add("reservations");
    if (!cap.dineIn) {
      hideNav.add("tables");
      hideNav.add("qr");
    }
    if (!cap.delivery) hideNav.add("delivery-zones");
  }
  if (role === "RESTAURANT_STAFF") {
    ["finance", "expenses", "settlements", "branches", "compare", "analytics", "insights", "audit", "staff", "settings", "marketing", "coupons", "growth", "partner"].forEach((id) => hideNav.add(id));
  }
  const nav = NAV.map((n) =>
    n.children
      ? { ...n, children: n.children.filter((c) => !hideNav.has(c.id)) }
      : n,
  ).filter((n) => (n.children?.length ? n.children.length > 0 : !hideNav.has(n.id)));
  const meItem: NavItem[] = role === "RESTAURANT_STAFF" ? [{ id: "me", label: "My Profile", icon: <UserRound className="h-4 w-4" /> }] : [];
  const fullNav = [...meItem, ...nav];

  const header = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-lg font-bold text-ink-900">Restaurant OS</h1>
          {kindLabel && <Badge tone="brand">{kindLabel}</Badge>}
          {workspace?.restaurant?.tier && <Badge tone="neutral">{RESTAURANT_TIER_LABEL[workspace.restaurant.tier as RestaurantTier] ?? workspace.restaurant.tier} plan</Badge>}
          {role !== "RESTAURANT_OWNER" && <Badge tone="warning">{role === "RESTAURANT_MANAGER" ? "Manager" : "Staff"} workspace</Badge>}
        </div>
        <p className="mt-0.5 text-xs text-ink-400">
          {stats?.kpis ? `Orders, menu, inventory, finance — ${branchName}` : "Loading demo restaurant…"}
          {cap && (
            <span className="ml-1 text-ink-300">
              · {[cap.dineIn && "Dine-in", cap.takeaway && "Takeaway", cap.delivery && "Delivery"].filter(Boolean).join(" / ")}
            </span>
          )}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {workspace?.group && workspace.group.restaurants.length > 1 && (
          <select
            value={branch}
            onChange={(e) => switchBranch(e.target.value)}
            aria-label="Switch group restaurant"
            className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs font-semibold text-ink-700 outline-none hover:border-brand-300 focus:border-brand-400"
          >
            <option value="">{workspace.group.name}</option>
            {workspace.group.restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        )}
        <select
          value={branch}
          onChange={(e) => switchBranch(e.target.value)}
          aria-label={isEmployee ? "Current venue" : "Switch branch or venue"}
          className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-xs font-semibold text-ink-700 outline-none hover:border-brand-300 focus:border-brand-400"
        >
          {venueList.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}{isEmployee && venueList.length === 1 ? " (your workspace)" : ""}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <DashboardShell nav={fullNav} section={section} onSection={setSection} role={role} header={header}>
      {section === "me" && <MyStaffProfile rid={branch} />}
      {section === "overview" && <Overview rid={branch} onOpen={setSection} />}
      {section === "orders" && <Orders rid={branch} />}
      {section === "kitchen" && <KitchenDisplay rid={branch} />}
      {section === "reservations" && <ReservationsSection rid={branch} />}
      {section === "tables" && <TableManagementSection rid={branch} />}
      {section === "menu-categories" && <MenuManager rid={branch} tab="categories" onOpen={setSection} />}
      {section === "menu-products" && <MenuManager rid={branch} tab="products" onOpen={setSection} />}
      {section === "menu-addons" && <MenuManager rid={branch} tab="addons" onOpen={setSection} />}
      {section === "menu-combos" && <MenuManager rid={branch} tab="combos" onOpen={setSection} />}
      {section === "recipes" && <RecipesSection rid={branch} />}
      {section === "menu-engineering" && <MenuEngineeringSection rid={branch} />}
      {section === "growth" && <GrowthCenterSection rid={branch} />}
      {section === "foodcost" && <FoodCostSection rid={branch} />}
      {section === "purchasing" && <PurchasingSection rid={branch} />}
      {section === "inventory" && <Inventory rid={branch} />}
      {section === "wastage" && <WastageSection rid={branch} />}
      {section === "delivery-zones" && <DeliveryZonesSection rid={branch} />}
      {section === "marketing" && <MarketingSection rid={branch} />}
      {section === "coupons" && <CouponsSection rid={branch} />}
      {section === "loyalty" && <LoyaltySection rid={branch} />}
      {section === "assistant" && <AssistantSection rid={branch} />}
      {section === "qr" && <QrOrderSection rid={branch} />}
      {section === "branches" && <BranchesSection rid={branch} />}
      {section === "compare" && <BranchCompareSection rid={branch} />}
      {section === "customers" && <Customers rid={branch} />}
      {section === "staff" && <StaffHubSection rid={branch} />}
      {section === "staff-scheduling" && <StaffSchedulingSection rid={branch} />}
      {section === "reviews" && <Reviews rid={branch} />}
      {section === "finance" && <FinanceSection rid={branch} onOpen={setSection} />}
      {section === "expenses" && <ExpensesSection rid={branch} />}
      {section === "settlements" && <SettlementsSection rid={branch} />}
      {section === "analytics" && <AnalyticsSection rid={branch} />}
      {section === "insights" && <InsightEngineSection rid={branch} />}
      {section === "settings" && <SettingsSection rid={branch} />}
      {section === "partner" && <PartnerAccountSection rid={branch} />}
      {section === "compliance" && <ComplianceSection rid={branch} />}
      {section === "notifications" && <NotificationsCenterSection rid={branch} />}
      {section === "audit" && <AuditLogSection rid={branch} />}
      {section === "menu" && <MenuManager rid={branch} tab="products" onOpen={setSection} />}
    </DashboardShell>
  );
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
    return () => {
      alive = false;
    };
  }, [path, key]);
  return { data, loading };
}

function Orders({ rid }: { rid: string }) {
  const { data, loading } = useFetch<{ orders: any[] }>(`restaurant/orders?restaurantId=${rid}`, `rst-orders-${rid}`);
  const cols: Column<any>[] = [
    { key: "id", header: "Order", cell: (o) => <span className="font-mono text-xs font-semibold text-brand-700">{o.id}</span> },
    { key: "customer", header: "Customer", cell: (o) => o.customerName },
    { key: "type", header: "Type", cell: (o) => <span className="text-ink-500">{o.orderType === "DINE_IN" && o.tableNo ? `DINE_IN · T${o.tableNo}` : o.orderType}</span>, hideBelow: "md" },
    { key: "items", header: "Items", cell: (o) => <span className="text-ink-500">{o.items?.reduce((a: any, i: any) => a + i.qty, 0) ?? 0}</span>, align: "center" },
    { key: "total", header: "Total", cell: (o) => <span className="font-semibold">{formatNepaliRupees(o.total)}</span>, align: "right" },
    { key: "status", header: "Status", cell: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "pay", header: "Payment", cell: (o) => <PaymentBadge status={o.paymentStatus} />, hideBelow: "md" },
    { key: "at", header: "Placed", cell: (o) => <span className="text-xs text-ink-400">{timeAgo(o.placedAt)}</span>, hideBelow: "lg" },
  ];
  return (
    <>
      <SectionHeader title="Live orders" sub="Full lifecycle from Pending to Delivered" />
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={data?.orders ?? []} loading={loading} empty="No orders yet." /></CardContent></Card>
    </>
  );
}

const MENU_TABS: { id: string; label: string }[] = [
  { id: "categories", label: "Categories" },
  { id: "products", label: "Products" },
  { id: "addons", label: "Add-ons" },
  { id: "combos", label: "Combos" },
];

function MenuManager({ rid, tab, onOpen }: { rid: string; tab: string; onOpen: (s: string) => void }) {
  const [reload, setReload] = React.useState(0);
  const { data, loading } = useFetch<{ menu: any[]; categories: any[]; combos: any[] }>(`restaurant/menu?restaurantId=${rid}`, `rst-menu-${rid}-${reload}`);
  const refresh = () => setReload((n) => n + 1);
  const maps: Record<string, string> = { categories: "menu-categories", products: "menu-products", addons: "menu-addons", combos: "menu-combos" };
  return (
    <>
      <SectionHeader title="Menu management" sub="Categories, products, add-ons and combo bundles — straight from the live menu" />
      <div className="mb-4 flex flex-wrap gap-1.5">
        {MENU_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => onOpen(maps[t.id])}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${tab === t.id ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "categories" && <MenuCategories menu={data?.menu ?? []} categories={data?.categories ?? []} loading={loading} rid={rid} onMutate={refresh} />}
      {tab === "products" && <MenuProducts menu={data?.menu ?? []} categories={data?.categories ?? []} loading={loading} rid={rid} onMutate={refresh} />}
      {tab === "addons" && <MenuAddons menu={data?.menu ?? []} loading={loading} rid={rid} onMutate={refresh} />}
      {tab === "combos" && <MenuCombos menu={data?.menu ?? []} combos={data?.combos ?? []} loading={loading} rid={rid} onMutate={refresh} />}
    </>
  );
}

function MenuProducts({ menu, categories, loading, rid, onMutate }: { menu: any[]; categories: any[]; loading: boolean; rid: string; onMutate: () => void }) {
  const { push } = useToast();
  const [editing, setEditing] = React.useState<null | { mode: string; item?: any }>(null);
  const [saving, setSaving] = React.useState(false);

  const post = async (payload: any) => {
    setSaving(true);
    try {
      await apiFetch("restaurant/menu", { method: "POST", body: JSON.stringify(payload) });
      return true;
    } catch {
      push("Could not save (demo API).", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveItem = async (itemId: string | undefined, payload: any) => {
    const ok = await post({ action: itemId ? "update-item" : "create-item", restaurantId: rid, itemId, ...payload });
    if (!ok) return;
    push(itemId ? "Item updated." : "Item added to menu.");
    setEditing(null);
    onMutate();
  };

  const toggle = async (m: any) => {
    const ok = await post({ action: "toggle-item", restaurantId: rid, itemId: m.id, available: !m.available });
    if (ok) { push(m.available ? "Item hidden (Off)." : "Item back on menu (Live)."); onMutate(); }
  };

  const removeItem = (m: any) => {
    if (!window.confirm(`Delete "${m.name}" from the menu?`)) return;
    post({ action: "delete-item", restaurantId: rid, itemId: m.id }).then((ok) => { if (ok) { push(`${m.name} removed.`); onMutate(); } });
  };

  const cols: Column<any>[] = [
    { key: "name", header: "Item", cell: (m) => (
        <div className="flex items-center gap-2.5">
          {m.image ? (
            <img src={`/api/restaurant/menu/image?itemId=${m.id}`} alt={m.name} className="h-10 w-10 shrink-0 rounded-xl object-cover" />
          ) : (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-xl">{m.emoji}</span>
          )}
          <div>
            <p className="font-semibold text-ink-900">{m.name} {m.isVeg ? <span className="text-[10px] text-green-700">VEG</span> : ""}</p>
            <p className="line-clamp-1 max-w-xs text-xs text-ink-400">{m.description}</p>
          </div>
        </div>
      ) },
    { key: "cat", header: "Category", cell: (m) => <Badge tone="neutral">{categories?.find((c) => c.id === m.categoryId)?.name ?? "Other"}</Badge>, hideBelow: "md" },
    { key: "price", header: "Price", cell: (m) => <span className="font-semibold">{formatNepaliRupees(m.basePrice)}</span>, align: "right" },
    { key: "cost", header: "Cost", cell: (m) => <span className="text-ink-400">{formatNepaliRupees(m.cost)}</span>, align: "right", hideBelow: "md" },
    { key: "sold", header: "14d sold", cell: (m) => formatNumber(m.soldCount ?? m.sold ?? 0), align: "center" },
    { key: "avail", header: "Available", cell: (m) => <Badge tone={m.available === false ? "danger" : "success"}>{m.available === false ? "Off" : "Live"}</Badge> },
    {
      key: "actions", header: "", align: "right",
      cell: (m) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => toggle(m)} title={m.available === false ? "Put live" : "Toggle off"} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Power className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setEditing({ mode: "edit", item: m })} title="Edit item" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => removeItem(m)} title="Delete item" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-red-500 hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-400">{menu?.length ?? 0} items · {categories?.length ?? 0} categories</p>
        <button onClick={() => setEditing({ mode: "create" })} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Plus className="h-4 w-4" /> Add item
        </button>
      </div>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={menu ?? []} loading={loading} empty="No menu items." /></CardContent></Card>
      {editing && (
        <ItemModal
          item={editing.mode === "edit" ? editing.item : null}
          categories={categories ?? []}
          rid={rid}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(p) => saveItem(editing.mode === "edit" ? (editing.item as any)?.id : undefined, p)}
          uploadImage={async (file: File) => {
            const key = await postImageFn(rid, editing?.mode === "edit" ? (editing.item as any)?.id : undefined, file);
            if (key) { push("Food photo uploaded."); onMutate(); return true; }
            push("Upload failed (max 3 MB, images only).", "error");
            return false;
          }}
        />
      )}
    </>
  );
}

async function postImageFn(rid: string, itemId: string | undefined, file: File): Promise<string | null> {
  if (!itemId) return null;
  const fd = new FormData();
  fd.append("itemId", itemId);
  fd.append("file", file);
  try {
    const res = await apiFetch<{ item: any }>("restaurant/menu/image", { method: "POST", body: fd });
    return res.item?.image ?? null;
  } catch {
    return null;
  }
}

function ItemModal({ item, categories, rid, saving, onClose, onSave, uploadImage }: { item: any | null; categories: any[]; rid: string; saving: boolean; onClose: () => void; onSave: (payload: any) => void; uploadImage: (file: File) => Promise<boolean> }) {
  const { push } = useToast();
  const [form, setForm] = React.useState({
    name: item?.name ?? "",
    emoji: item?.emoji ?? "🍽️",
    categoryId: item?.categoryId ?? categories[0]?.id ?? "",
    basePrice: item?.basePrice ?? "",
    cost: item?.cost ?? "",
    isVeg: item?.isVeg ?? false,
    prepMinutes: item?.prepMinutes ?? 15,
    description: item?.description ?? "",
    available: item?.available ?? true,
  });
  const [thumb, setThumb] = React.useState<string | null>(item?.image ?? null);
  const [picked, setPicked] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const onPick = (f: File | undefined) => {
    setPicked(f ?? null);
    if (preview) { URL.revokeObjectURL(preview); setPreview(null); }
    if (f) setPreview(URL.createObjectURL(f));
  };

  const doUpload = async () => {
    if (!picked) return;
    setUploading(true);
    try {
      const ok = await uploadImage(picked);
      if (ok) {
        setPicked(null);
        if (preview) { URL.revokeObjectURL(preview); setPreview(null); }
      }
    } finally {
      setUploading(false);
    }
  };

  const removePick = () => { setPicked(null); if (preview) { URL.revokeObjectURL(preview); setPreview(null); } if (fileRef.current) fileRef.current.value = ""; };
  return (
    <Modal open={true} onClose={onClose} title={item ? `Edit — ${item.name}` : "Add menu item"} size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={() => onSave({ ...form, basePrice: Number(form.basePrice), cost: form.cost === "" ? undefined : Number(form.cost), prepMinutes: Number(form.prepMinutes) })} disabled={saving || !form.name.trim() || !form.basePrice} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            {saving ? "Saving…" : item ? "Save changes" : "Add item"}
          </button>
        </div>
      }>
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Item name *</label>
          <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Chicken biryani" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div className="col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Food photo</label>
          {item ? (
            <div className="flex items-center gap-3">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-dashed border-ink-300 bg-ink-50">
                {preview ? <img src={preview} alt="preview" className="h-full w-full object-cover" />
                  : thumb ? <img src={`/api/restaurant/menu/image?itemId=${item.id}`} alt="current" className="h-full w-full object-cover" />
                  : <span className="text-3xl">{form.emoji}</span>}
              </div>
              <div className="flex-1 space-y-2">
                <input ref={fileRef} type="file" accept="image/*" onChange={(e) => onPick(e.target.files?.[0])} className="hidden" />
                <button onClick={() => fileRef.current?.click()} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-xs font-bold text-ink-600 hover:bg-ink-50">Choose file…</button>
                {picked && (
                  <div className="flex gap-2">
                    <button onClick={doUpload} disabled={uploading} className="flex-1 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-500 disabled:opacity-50">{uploading ? "Uploading…" : "Upload"}</button>
                    <button onClick={removePick} className="rounded-xl border border-ink-200 px-2.5 py-1.5 text-xs font-bold text-red-500 hover:bg-red-50">Clear</button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-ink-200 bg-ink-50 px-3 py-2.5 text-xs text-ink-400">Save the item first, then open Edit to upload a food photo (max 3 MB, image files).</p>
          )}
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Emoji</label>
          <input value={form.emoji} onChange={(e) => set("emoji", e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Category</label>
          <select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Price (Rs) *</label>
          <input type="number" min={1} value={form.basePrice} onChange={(e) => set("basePrice", e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Cost (Rs)</label>
          <input type="number" min={0} value={form.cost} onChange={(e) => set("cost", e.target.value)} placeholder="auto" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Prep (min)</label>
          <input type="number" min={1} value={form.prepMinutes} onChange={(e) => set("prepMinutes", e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <label className="flex items-center gap-2 pt-6 text-sm font-semibold text-ink-700">
          <input type="checkbox" checked={form.isVeg} onChange={(e) => set("isVeg", e.target.checked)} className="h-4 w-4" /> Veg item
        </label>
        <div className="col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Description</label>
          <input value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Short description shown on the menu" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        {item && (
          <label className="col-span-2 flex items-center gap-2 rounded-xl border border-ink-200 px-3 py-2.5 text-sm font-semibold text-ink-700">
            <input type="checkbox" checked={form.available} onChange={(e) => set("available", e.target.checked)} className="h-4 w-4" /> Available on menu ({form.available ? "Live" : "Off"})
          </label>
        )}
      </div>
    </Modal>
  );
}

function MenuCategories({ menu, categories, loading, rid, onMutate }: { menu: any[]; categories: any[]; loading: boolean; rid: string; onMutate: () => void }) {
  const { push } = useToast();
  const [editing, setEditing] = React.useState<null | { mode: string; category?: any }>(null);
  const [saving, setSaving] = React.useState(false);

  const post = async (payload: any) => {
    setSaving(true);
    try {
      await apiFetch("restaurant/menu", { method: "POST", body: JSON.stringify(payload) });
      return true;
    } catch {
      push("Could not save (demo API).", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveCat = async (categoryId: string | undefined, name: string) => {
    const ok = await post({ action: categoryId ? "update-category" : "create-category", restaurantId: rid, categoryId, name });
    if (!ok) return;
    push(categoryId ? "Category renamed." : "Category added.");
    setEditing(null);
    onMutate();
  };

  const removeCat = (row: any) => {
    if (!window.confirm(`Delete "${row.name}"? Categories that still contain items cannot be removed.`)) return;
    post({ action: "delete-category", restaurantId: rid, categoryId: row.id }).then((ok) => { if (ok) { push(`${row.name} removed.`); onMutate(); } });
  };

  const rows = (categories ?? []).map((c: any) => {
    const items = menu.filter((m) => m.categoryId === c.id);
    return {
      id: c.id,
      name: c.name,
      items: items.length,
      sold: items.reduce((a, i) => a + (i.soldCount ?? 0), 0),
      avg: items.length ? Math.round(items.reduce((a, i) => a + i.basePrice, 0) / items.length) : 0,
      top: items.sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0))[0]?.name ?? "—",
    };
  }).sort((a, b) => b.sold - a.sold);
  const cols: Column<any>[] = [
    { key: "name", header: "Category", cell: (c) => <span className="font-semibold text-ink-900">{c.name}</span> },
    { key: "items", header: "Products", cell: (c) => c.items, align: "center" },
    { key: "sold", header: "14d sold", cell: (c) => formatNumber(c.sold), align: "center" },
    { key: "avg", header: "Avg price", cell: (c) => formatNepaliRupees(c.avg), align: "right" },
    { key: "top", header: "Best seller", cell: (c) => <span className="text-xs text-ink-500">{c.top}</span> },
    {
      key: "actions", header: "", align: "right",
      cell: (c) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => setEditing({ mode: "edit", category: (categories ?? []).find((x) => x.id === c.id) })} title="Rename" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => removeCat(c)} title="Delete category" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-red-500 hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs text-ink-400">Sort by 14-day sales</p>
        <button onClick={() => setEditing({ mode: "create" })} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Plus className="h-4 w-4" /> Add category
        </button>
      </div>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={rows} loading={loading} empty="No categories yet." /></CardContent></Card>
      {editing && (
        <CategoryModal
          category={editing.mode === "edit" ? editing.category : (editing.category as any) ?? null}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(name: string) => saveCat(editing.mode === "edit" ? (editing.category as any)?.id : undefined, name)}
        />
      )}
    </>
  );
}

function CategoryModal({ category, saving, onClose, onSave }: { category: any | null; saving: boolean; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = React.useState(category?.name ?? "");
  return (
    <Modal open={true} onClose={onClose} title={category ? `Rename — ${category.name}` : "Add category"} size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={() => onSave(name)} disabled={saving || !name.trim()} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            {saving ? "Saving…" : category ? "Save" : "Add category"}
          </button>
        </div>
      }>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Category name *</label>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Starters" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
    </Modal>
  );
}

type AddonRow = { id: string; label: string; price: number; itemIds: string[] };

function addonCatalog(menu: any[]): AddonRow[] {
  const seen = new Map<string, AddonRow>();
  for (const m of menu ?? []) {
    for (const a of m.addons ?? []) {
      const key = a.label.toLowerCase();
      const cur = seen.get(key);
      if (cur) {
        cur.itemIds.push(m.id);
      } else {
        seen.set(key, { id: key, label: a.label, price: a.price, itemIds: [m.id] });
      }
    }
  }
  return [...seen.values()].sort((a, b) => b.itemIds.length - a.itemIds.length);
}

function MenuAddons({ menu, loading, rid, onMutate }: { menu: any[]; loading: boolean; rid: string; onMutate: () => void }) {
  const { push } = useToast();
  const [saving, setSaving] = React.useState(false);
  const [editing, setEditing] = React.useState<null | { mode: "create" | "edit" | "items"; addon: AddonRow | null }>(null);
  const rows = addonCatalog(menu);

  const post = async (payload: any, okMsg: string) => {
    setSaving(true);
    try {
      await apiFetch("restaurant/menu", { method: "POST", body: JSON.stringify({ restaurantId: rid, ...payload }) });
      push(okMsg, "success");
      setEditing(null);
      onMutate();
      return true;
    } catch (e: any) {
      push(e?.message ?? "Could not save (demo API).", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const removeAddon = (a: AddonRow) => {
    if (!window.confirm(`Delete "${a.label}" from ${a.itemIds.length} menu item(s)?`)) return;
    post({ action: "delete-addon", from: a.label, itemIds: a.itemIds }, `${a.label} removed.`);
  };

  const cols: Column<AddonRow>[] = [
    { key: "label", header: "Add-on", cell: (a) => <span className="font-semibold text-ink-900">{a.label}</span> },
    { key: "price", header: "Price", cell: (a) => <span className="font-semibold">{formatNepaliRupees(a.price)}</span>, align: "right" },
    { key: "count", header: "Items offering", cell: (a) => <Badge tone="brand">{a.itemIds.length}</Badge>, align: "center" },
    {
      key: "actions", header: "", align: "right",
      cell: (a) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => setEditing({ mode: "items", addon: a })} title="Choose menu items" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Boxes className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setEditing({ mode: "edit", addon: a })} title="Edit add-on" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => removeAddon(a)} title="Delete add-on" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-red-500 hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <Card className="mb-4">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="text-sm font-bold text-ink-900">Add-on upsell catalog</p>
            <p className="text-xs text-ink-400">Extras priced per add-on and offered on the menu items you choose.</p>
          </div>
          <div className="flex items-center gap-6">
            <div><p className="text-2xl font-bold text-ink-900">{rows.length}</p><p className="text-[11px] text-ink-400">unique add-ons</p></div>
            <div><p className="text-2xl font-bold text-ink-900">{rows.reduce((a, r) => a + r.itemIds.length, 0)}</p><p className="text-[11px] text-ink-400">menu placements</p></div>
            <button onClick={() => setEditing({ mode: "create", addon: null })} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white hover:bg-ink-800">
              <Plus className="h-4 w-4" /> Add add-on
            </button>
          </div>
        </CardContent>
      </Card>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={rows} loading={loading} empty="No add-ons yet — create one to upsell extras at the till." /></CardContent></Card>

      {editing?.mode === "create" && (
        <AddonModal menu={menu} saving={saving} onClose={() => setEditing(null)}
          onSave={(p) => post({ action: "create-addon", ...p }, `Add-on "${p.label}" created.`)} />
      )}
      {editing?.mode === "edit" && editing.addon && (
        <AddonModal addon={editing.addon} saving={saving} onClose={() => setEditing(null)}
          onSave={(p) => post({ action: "update-addon", ...p, from: editing.addon!.label, itemIds: editing.addon!.itemIds }, `Add-on "${p.label}" updated.`)} />
      )}
      {editing?.mode === "items" && editing.addon && (
        <AddonItemsModal menu={menu} addon={editing.addon} saving={saving} onClose={() => setEditing(null)}
          onSave={(itemIds) => post({ action: "attach-addon", label: editing.addon!.label, itemIds }, `Add-on "${editing.addon!.label}" applied to ${itemIds.length} item(s).`)} />
      )}
    </>
  );
}

function AddonModal({ addon, menu = [], saving, onClose, onSave }: { addon?: AddonRow; menu?: any[]; saving: boolean; onClose: () => void; onSave: (p: { label: string; price: number; itemIds: string[] }) => void }) {
  const [label, setLabel] = React.useState(addon?.label ?? "");
  const [price, setPrice] = React.useState(String(addon?.price ?? 30));
  const [itemIds, setItemIds] = React.useState<string[]>(addon?.itemIds ?? []);
  return (
    <Modal open={true} onClose={onClose} title={addon ? `Edit — ${addon.label}` : "Add add-on"} size="md"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button
            onClick={() => onSave({ label, price: Number(price), itemIds })}
            disabled={saving || !label.trim() || !Number(price)}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50"
          >
            {saving ? "Saving…" : addon ? "Save changes" : "Create add-on"}
          </button>
        </div>
      }>
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Add-on name *</label>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Extra Cheese" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Price (Rs.) *</label>
          <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        {!addon && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Offer on *</label>
            <ItemPicker menu={menu} selected={itemIds} onToggle={(id) => setItemIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} min={1} />
          </div>
        )}
      </div>
    </Modal>
  );
}

function AddonItemsModal({ addon, menu, saving, onClose, onSave }: { addon: AddonRow; menu: any[]; saving: boolean; onClose: () => void; onSave: (itemIds: string[]) => void }) {
  const [itemIds, setItemIds] = React.useState<string[]>(addon.itemIds);
  return (
    <Modal open={true} onClose={onClose} title={`Where to offer — ${addon.label}`} size="md"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={() => onSave(itemIds)} disabled={saving || !itemIds.length} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            {saving ? "Saving…" : "Save items"}
          </button>
        </div>
      }>
      <p className="mb-3 text-xs text-ink-400">Tick the dishes that should show this add-on. Items left unticked lose it.</p>
      <ItemPicker menu={menu} selected={itemIds} onToggle={(id) => setItemIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} min={1} />
    </Modal>
  );
}

function ItemPicker({ menu, selected, onToggle, min = 0 }: { menu: any[]; selected: string[]; onToggle: (id: string) => void; min?: number }) {
  const [q, setQ] = React.useState("");
  const list = (menu ?? []).filter((m) => !q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase()));
  const missing = Math.max(0, min - selected.length);
  return (
    <div>
      <SearchInput value={q} onChange={setQ} placeholder="Search menu items" className="mb-2" />
      <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-ink-200 p-1.5">
        {list.length === 0 && <p className="px-2 py-3 text-center text-xs text-ink-400">No menu items match.</p>}
        {list.map((m) => {
          const on = selected.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onToggle(m.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${on ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-ink-50"}`}
            >
              <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-300"}`}>
                {on && <span className="text-[10px] leading-none">✓</span>}
              </span>
              <span className="text-base">{m.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink-800">{m.name}</span>
                <span className="block text-[11px] text-ink-400">{formatNepaliRupees(m.basePrice)}</span>
              </span>
              {m.available === false && <Badge tone="danger">Off</Badge>}
            </button>
          );
        })}
      </div>
      <p className={`mt-2 text-xs ${missing ? "font-semibold text-brand-700" : "text-ink-400"}`}>
        {selected.length} selected{missing ? ` · pick ${missing} more to continue` : ""}
      </p>
    </div>
  );
}

type ComboRow = { id: string; name: string; description: string; emoji: string; itemIds: string[]; discountPct: number; available: boolean };

function MenuCombos({ menu, combos, loading, rid, onMutate }: { menu: any[]; combos: any[]; loading: boolean; rid: string; onMutate: () => void }) {
  const { push } = useToast();
  const [saving, setSaving] = React.useState(false);
  const [editing, setEditing] = React.useState<null | { mode: "create" | "edit"; combo: ComboRow | null }>(null);
  const byId = new Map((menu ?? []).map((m) => [m.id, m]));
  const priced = (combos ?? []).map((c) => {
    const picks = (c.itemIds ?? []).map((id: string) => byId.get(id)).filter(Boolean) as any[];
    const original = picks.reduce((a, p) => a + (p.basePrice ?? 0), 0);
    const price = comboBundlePrice(original, c.discountPct ?? 0);
    return { ...c, picks, original, price, save: original - price };
  });

  const post = async (payload: any, okMsg: string) => {
    setSaving(true);
    try {
      await apiFetch("restaurant/menu", { method: "POST", body: JSON.stringify({ restaurantId: rid, ...payload }) });
      push(okMsg, "success");
      setEditing(null);
      onMutate();
      return true;
    } catch (e: any) {
      push(e?.message ?? "Could not save (demo API).", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggle = (c: ComboRow) =>
    post({ action: "toggle-combo", comboId: c.id, available: !c.available }, c.available ? `${c.name} paused.` : `${c.name} is live.`);

  const removeCombo = (c: ComboRow) => {
    if (!window.confirm(`Delete combo "${c.name}"?`)) return;
    post({ action: "delete-combo", comboId: c.id }, `${c.name} removed.`);
  };

  const cols: Column<any>[] = [
    { key: "name", header: "Combo", cell: (c) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-lg">{c.emoji}</span>
          <div className="min-w-0">
            <p className="font-semibold text-ink-900">{c.name}</p>
            <p className="line-clamp-1 max-w-xs text-xs text-ink-400">{c.description || "No description"}</p>
          </div>
        </div>
      ) },
    { key: "items", header: "Includes", cell: (c) => (
        <span className="text-xs text-ink-600">{c.picks.length ? c.picks.map((p: any) => `${p.emoji} ${p.name}`).join(" + ") : "—"}</span>
      ), hideBelow: "lg" },
    { key: "original", header: "Alone", cell: (c) => <span className="line-through text-ink-400">{formatNepaliRupees(c.original)}</span>, align: "right", hideBelow: "md" },
    { key: "price", header: "Combo price", cell: (c) => <span className="font-bold text-brand-700">{formatNepaliRupees(c.price)}</span>, align: "right" },
    { key: "save", header: "You save", cell: (c) => <Badge tone="success">{c.discountPct}% · {formatNepaliRupees(c.save)}</Badge>, align: "center", hideBelow: "sm" },
    { key: "avail", header: "Status", cell: (c) => <Badge tone={c.available ? "success" : "danger"}>{c.available ? "Live" : "Off"}</Badge> },
    {
      key: "actions", header: "", align: "right",
      cell: (c) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={() => toggle(c)} title={c.available ? "Take off menu" : "Put on menu"} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Power className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => setEditing({ mode: "edit", combo: c })} title="Edit combo" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-ink-500 hover:bg-ink-100">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => removeCombo(c)} title="Delete combo" className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-ink-200 text-red-500 hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-400">{priced.length} bundles · priced off the live menu</p>
        <button onClick={() => setEditing({ mode: "create", combo: null })} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Plus className="h-4 w-4" /> Add combo
        </button>
      </div>
      <Card><CardContent className="p-0"><DataTable columns={cols} rows={priced} loading={loading} empty="No combos yet — bundle two or more dishes to raise average order value." /></CardContent></Card>

      {editing && (
        <ComboModal
          combo={editing.combo}
          menu={menu}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(p) => post({ action: editing.mode === "edit" ? "update-combo" : "create-combo", comboId: editing.combo?.id, ...p }, editing.mode === "edit" ? `${p.name} updated.` : `${p.name} created.`)}
        />
      )}
    </>
  );
}

function ComboModal({ combo, menu, saving, onClose, onSave }: { combo: ComboRow | null; menu: any[]; saving: boolean; onClose: () => void; onSave: (p: { name: string; description: string; emoji: string; itemIds: string[]; discountPct: number }) => void }) {
  const [name, setName] = React.useState(combo?.name ?? "");
  const [emoji, setEmoji] = React.useState(combo?.emoji ?? "🍽️");
  const [description, setDescription] = React.useState(combo?.description ?? "");
  const [itemIds, setItemIds] = React.useState<string[]>(combo?.itemIds ?? []);
  const [discountPct, setDiscountPct] = React.useState(combo?.discountPct ?? 15);
  const byId = new Map((menu ?? []).map((m) => [m.id, m]));
  const original = itemIds.reduce((a, id) => a + (byId.get(id)?.basePrice ?? 0), 0);
  const price = comboBundlePrice(original, discountPct);
  const ready = name.trim() && itemIds.length >= 2;

  return (
    <Modal open={true} onClose={onClose} title={combo ? `Edit — ${combo.name}` : "Add combo"} size="md"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button
            onClick={() => onSave({ name, emoji, description, itemIds, discountPct })}
            disabled={saving || !ready}
            className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50"
          >
            {saving ? "Saving…" : combo ? "Save changes" : "Create combo"}
          </button>
        </div>
      }>
      <div className="space-y-4">
        <div className="flex gap-3">
          <div className="w-20 shrink-0">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Emoji</label>
            <input value={emoji} onChange={(e) => setEmoji(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 px-2 text-center text-lg" />
          </div>
          <div className="min-w-0 flex-1">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Combo name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Momo + Drink Combo" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="One line shown under the combo name" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Items in this combo * (pick 2+)</label>
          <ItemPicker menu={menu} selected={itemIds} onToggle={(id) => setItemIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} min={2} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-ink-400">Discount off the bundle</label>
            <span className="rounded-lg bg-brand-50 px-2 py-0.5 text-sm font-bold text-brand-700">{discountPct}%</span>
          </div>
          <input type="range" min={0} max={50} step={1} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="w-full accent-brand-600" />
          <div className="mt-2 flex items-center justify-between rounded-xl bg-ink-50 px-3 py-2.5 text-sm">
            <span className="text-ink-500">Alone <span className="font-semibold text-ink-700 line-through">{formatNepaliRupees(original)}</span></span>
            <span className="font-bold text-brand-700">Combo {formatNepaliRupees(price)}</span>
            <span className="text-xs font-semibold text-green-700">Save {formatNepaliRupees(original - price)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}

type RecipeLine = { ingredientId: string; qty: number };

export function RecipesSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [reload, setReload] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const [editing, setEditing] = React.useState<null | { recipe: any | null }>(null);
  const { data, loading } = useFetch<{ menu: any[]; recipes: any[]; foodCostTarget?: number }>(`restaurant/menu?restaurantId=${rid}`, `rst-recipes-${rid}-${reload}`);
  const { data: inv } = useFetch<{ ingredients: any[] }>(`restaurant/inventory?restaurantId=${rid}`, `rst-recipes-inv-${rid}`);

  const menu = data?.menu ?? [];
  const ingredients = inv?.ingredients ?? [];
  const recipes = [...(data?.recipes ?? [])].sort((a, b) => b.foodCostPct - a.foodCostPct);
  const covered = new Set(recipes.map((r) => r.itemId));
  const missing = menu.filter((m) => !covered.has(m.id));
  const [target, setTarget] = React.useState(38);
  React.useEffect(() => {
    if (typeof data?.foodCostTarget === "number") setTarget(data.foodCostTarget);
  }, [data?.foodCostTarget]);

  const tally = recipes.reduce(
    (acc, r) => {
      acc[foodCostStatus(r.foodCostPct, target)] += 1;
      return acc;
    },
    { HEALTHY: 0, ATTENTION: 0, CRITICAL: 0 } as Record<FoodCostStatus, number>,
  );

  const post = async (payload: any, okMsg: string) => {
    setSaving(true);
    try {
      await apiFetch("restaurant/menu", { method: "POST", body: JSON.stringify({ restaurantId: rid, ...payload }) });
      push(okMsg, "success");
      setEditing(null);
      setReload((n) => n + 1);
    } catch (e: any) {
      push(e?.message ?? "Could not save the recipe.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SectionHeader
        title="Recipes"
        sub={`${recipes.length} of ${menu.length} dishes have a BOM · ${missing.length} still need one · ${tally.HEALTHY} healthy, ${tally.ATTENTION} attention, ${tally.CRITICAL} critical at ${target}%`}
        extra={
          <div className="flex flex-wrap items-center gap-3">
            <FoodCostTargetControl rid={rid} value={target} onChange={setTarget} />
            <Button onClick={() => setEditing({ recipe: null })} disabled={!menu.length}>
              <BookOpen className="h-4 w-4" /> Add recipe
            </Button>
          </div>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading && <Skeleton className="h-64 w-full md:col-span-2 xl:col-span-3" />}
        {!loading && recipes.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400 md:col-span-2 xl:col-span-3">No recipes on file yet.</p>}
        {recipes.map((r: any) => {
          const st = foodCostStatus(r.foodCostPct, target);
          const tone = st === "HEALTHY" ? "text-success" : st === "ATTENTION" ? "text-amber-600" : "text-danger";
          return (
            <Card key={r.itemId} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{r.emoji}</span>
                  <div>
                    <p className="font-semibold text-ink-900">{r.name}</p>
                    <p className="text-xs text-ink-400">{formatNepaliRupees(r.basePrice)} · target {target}%</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-display text-xl font-bold ${tone}`}>{r.foodCostPct}%</p>
                  <p className="text-[11px] text-ink-400">food cost</p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <FoodCostStatusChip st={st} headroom={foodCostHeadroom(r.foodCostPct, target)} />
                <span className="text-[11px] text-ink-400">
                  margin {formatNepaliRupees(r.basePrice - r.totalCost)} · {marginPctFromFoodCost(r.foodCostPct)}%
                </span>
              </div>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-ink-400">Ingredients</p>
              <div className="mt-1.5 space-y-1">
                {r.ingredients.map((i: any) => (
                  <div key={i.id} className="flex items-center justify-between rounded-lg bg-ink-50/60 px-2.5 py-1.5 text-xs">
                    <span className="text-ink-700">{i.name} <span className="text-ink-400">({i.qty} {i.unit})</span></span>
                    <span className="font-semibold text-ink-600">{formatNepaliRupees(i.lineCost, { compact: true })}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-2.5 pt-1 text-xs">
                  <span className="text-ink-400">Ingredients · packaging</span>
                  <span className="font-semibold text-ink-700">{formatNepaliRupees(r.unitCost)} + {formatNepaliRupees(r.packagingCost, { compact: true })}</span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-ink-100 pt-3">
                <button onClick={() => setEditing({ recipe: r })} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50">Edit</button>
                <button
                  onClick={() => post({ action: "delete-recipe", itemId: r.itemId }, `Recipe for ${r.name} removed.`)}
                  disabled={saving}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-red-50 disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {editing && (
        <RecipeModal
          recipe={editing.recipe}
          recipes={recipes}
          menu={menu}
          ingredients={ingredients}
          rid={rid}
          target={target}
          onTargetChange={setTarget}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={(payload) => post({ action: "save-recipe", ...payload }, payload.itemId ? "Recipe saved." : "Recipe created.")}
        />
      )}
    </>
  );
}

function RecipeModal({ recipe, recipes, menu, ingredients, rid, target, onTargetChange, saving, onClose, onSave }: {
  recipe: any | null;
  recipes: any[];
  menu: any[];
  ingredients: any[];
  rid: string;
  target: number;
  onTargetChange: (t: number) => void;
  saving: boolean;
  onClose: () => void;
  onSave: (p: { itemId: string; packagingCost: number; ingredients: RecipeLine[] }) => void;
}) {
  const byId = new Map((menu ?? []).map((m) => [m.id, m]));
  const priced = new Map((ingredients ?? []).map((i) => [i.id, i]));

  const [itemId, setItemId] = React.useState(recipe?.itemId ?? "");
  const [packaging, setPackaging] = React.useState(String(recipe?.packagingCost ?? 0));
  const [lines, setLines] = React.useState<RecipeLine[]>(
    (recipe?.ingredients ?? []).map((i: any) => ({ ingredientId: i.ingredientId, qty: i.qty })),
  );

  const item = byId.get(itemId);
  // Saving is an upsert, so any dish can be picked. Warn when it already has a BOM.
  const clash = !recipe && itemId ? (recipes ?? []).find((r) => r.itemId === itemId) : null;
  const options = menu.filter(Boolean);

  const addLine = () => {
    const used = new Set(lines.map((l) => l.ingredientId));
    const next = (ingredients ?? []).find((i) => !used.has(i.id));
    if (!next) return;
    setLines((s) => [...s, { ingredientId: next.id, qty: 1 }]);
  };
  const setQty = (idx: number, raw: string) =>
    setLines((s) => s.map((l, i) => (i === idx ? { ...l, qty: Number(raw) } : l)));

  const unitCost = lines.reduce((a, l) => {
    const ing = priced.get(l.ingredientId);
    if (!Number.isFinite(l.qty)) return a;
    return a + l.qty * (ing?.purchasePrice ?? 0) * (1 + (ing?.wastage ?? 0) / 100);
  }, 0);
  const totalCost = unitCost + (Number(packaging) || 0);
  const pct = item?.basePrice > 0 ? (totalCost / item.basePrice) * 100 : 0;
  const st = foodCostStatus(pct, target);
  const tone = st === "HEALTHY" ? "text-success" : st === "ATTENTION" ? "text-amber-600" : "text-danger";
  const valid = !!itemId && lines.length > 0 && lines.every((l) => l.ingredientId && Number.isFinite(l.qty) && l.qty > 0);

  return (
    <Modal open={true} onClose={onClose} title={recipe ? `Edit recipe — ${recipe.name}` : "Add recipe"} size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <p className="text-xs text-ink-400">Costs update from live ingredient purchase prices.</p>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
            <button
              onClick={() => onSave({ itemId, packagingCost: Number(packaging) || 0, ingredients: lines })}
              disabled={saving || !valid}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50"
            >
              {saving ? "Saving…" : recipe ? "Save recipe" : "Create recipe"}
            </button>
          </div>
        </div>
      }>
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Dish *</label>
          {recipe ? (
            <div className="flex h-10 items-center gap-2 rounded-xl border border-ink-200 bg-ink-50 px-3 text-sm">
              <span>{recipe.emoji}</span><span className="font-semibold text-ink-800">{recipe.name}</span>
            </div>
          ) : (
            <select value={itemId} onChange={(e) => { setItemId(e.target.value); setLines([]); }} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              <option value="">Select a dish…</option>
              {options.map((m: any) => <option key={m.id} value={m.id}>{m.emoji} {m.name} — {formatNepaliRupees(m.basePrice)}</option>)}
            </select>
          )}
          {!recipe && !menu.length && <p className="mt-1.5 text-xs text-ink-400">No dishes in this menu yet.</p>}
          {clash && (
            <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800">
              {item?.name} already has {clash.ingredients.length} ingredient line(s) at {clash.foodCostPct}% — saving replaces them.
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-ink-400">Ingredients *</label>
            <button type="button" onClick={addLine} className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 hover:bg-brand-100">+ Add line</button>
          </div>
          {lines.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 py-6 text-center text-xs text-ink-400">No ingredient lines yet.</p>}
          <div className="space-y-1.5">
            {lines.map((l, idx) => {
              const ing = priced.get(l.ingredientId);
              const line = (Number.isFinite(l.qty) ? l.qty : 0) * (ing?.purchasePrice ?? 0);
              return (
                <div key={`${l.ingredientId}-${idx}`} className="flex items-center gap-2 rounded-xl border border-ink-200 px-2.5 py-2">
                  <select
                    value={l.ingredientId}
                    onChange={(e) => setLines((s) => s.map((x, i) => (i === idx ? { ...x, ingredientId: e.target.value } : x)))}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-ink-200 bg-white px-2 text-sm"
                  >
                    <option value="">Select…</option>
                    {(ingredients ?? []).filter((i) => i.id === l.ingredientId || !lines.some((x, j) => j !== idx && x.ingredientId === i.id))
                      .map((i) => <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>)}
                  </select>
                  <input
                    type="number" min={0} step="0.001" value={Number.isFinite(l.qty) ? l.qty : ""}
                    onChange={(e) => setQty(idx, e.target.value)}
                    placeholder="0" className="h-9 w-24 rounded-lg border border-ink-200 px-2 text-sm"
                  />
                  <span className="w-16 shrink-0 text-right text-xs font-semibold text-ink-600">{formatNepaliRupees(line, { compact: true })}</span>
                  <button
                    type="button"
                    onClick={() => setLines((s) => s.filter((_, i) => i !== idx))}
                    className="shrink-0 rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-danger"
                    aria-label="Remove line"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Packaging cost (Rs.)</label>
            <input type="number" min={0} value={packaging} onChange={(e) => setPackaging(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Kitchen-wide food cost target</p>
            <FoodCostTargetControl rid={rid} value={target} onChange={onTargetChange} />
            <p className="mt-1.5 text-[11px] text-ink-400">
              Applies to every dish, not just this one. This recipe grades at <span className="font-semibold text-ink-700">{pct.toFixed(1)}%</span> against {target}%.
            </p>
          </div>
        </div>

        {item && (
          <div className="rounded-xl border border-ink-200 bg-ink-50/70 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-500">Ingredient cost</span>
              <span className="font-semibold text-ink-800">{formatNepaliRupees(unitCost)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="text-ink-500">Total cost (incl. packaging)</span>
              <span className="font-semibold text-ink-800">{formatNepaliRupees(totalCost)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-ink-200 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Food cost vs {formatNepaliRupees(item.basePrice)}</span>
              <span className={`font-display text-lg font-bold ${tone}`}>{pct.toFixed(1)}%</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">Cost status</span>
              <FoodCostStatusChip st={st} headroom={foodCostHeadroom(pct, target)} />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">That leaves margin</span>
              <span className="text-xs font-semibold text-emerald-700">
                {formatNepaliRupees(item.basePrice - totalCost)} · {marginPctFromFoodCost(pct)}%
              </span>
            </div>
            {pct > target && (
              <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
                To hit {target}% this dish needs to sell at {formatNepaliRupees(priceForFoodCostTarget(totalCost, target))}
                {priceForFoodCostTarget(totalCost, target) > item.basePrice
                  ? ` (${formatNepaliRupees(priceForFoodCostTarget(totalCost, target) - item.basePrice)} above its current price).`
                  : ", or its ingredient cost needs trimming."}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

const ENTRY_UNITS = ["kg", "g", "L", "Ltr", "ml", "pcs", "packet", "bag", "bunch", "box", "unit"];
const ENTRY_CATEGORIES = ["General", "Vegetables", "Fruits", "Dairy", "Meat & Poultry", "Grains & Dry Goods", "Spices & Condiments", "Beverages", "Packaging", "Kitchen Supplies"];
const ENTRY_LOCATIONS = ["Dry store", "Chiller", "Freezer", "Pantry", "Bar", "Other"];

export function Inventory({ rid }: { rid: string }) {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
  const [entry, setEntry] = React.useState<null | { supplierId: string; invoiceNo: string; ingredientId: string; category: string; qty: string; unit: string; rate: string; batchNo: string; expiryDate: string; storageLocation: string; approvedBy: string }>(null);
  const { data, loading } = useFetch<{ ingredients: any[]; transactions: any[]; suppliers: any[]; purchaseEntries: any[] }>(`restaurant/inventory?restaurantId=${rid}`, `rst-inv-${tick}`);
  const low = (data?.ingredients ?? []).filter((i) => (i.stock ?? 0) < (i.minStock ?? 10));
  const me = readClientSession()?.name ?? "You";
  const selIng = (data?.ingredients ?? []).find((i) => i.id === entry?.ingredientId);
  const entryAmount = entry && Number(entry.qty) > 0 && Number(entry.rate) >= 0 ? Math.round(Number(entry.qty) * Number(entry.rate)) : 0;

  const submitEntry = async () => {
    if (!entry || !entry.ingredientId || !(Number(entry.qty) > 0) || entry.rate === "" || Number(entry.rate) < 0) {
      push("Pick an item, a quantity and a purchase rate.", "error");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("restaurant/inventory/purchase-entry", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: rid, supplierId: entry.supplierId, invoiceNo: entry.invoiceNo, ingredientId: entry.ingredientId,
          category: entry.category, qty: Number(entry.qty), unit: entry.unit, rate: Number(entry.rate),
          batchNo: entry.batchNo, expiryDate: entry.expiryDate || null, storageLocation: entry.storageLocation, approvedBy: entry.approvedBy,
        }),
      });
      push(`Stock in recorded for ${selIng?.name ?? "item"} — ${formatNepaliRupees(entryAmount)}`);
      setEntry(null);
      setTick((n) => n + 1);
    } catch (e: any) {
      push(e?.message ?? "Could not save the purchase entry.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <SectionHeader
        title="Inventory & food costing"
        sub={`${low.length} ingredients below minimum stock`}
        extra={
          <div className="flex flex-wrap items-center gap-2">
            {low.length > 0 && <Badge tone="danger">{low.length} low stock</Badge>}
            <Button onClick={() => setEntry({ supplierId: "sup_1", invoiceNo: "", ingredientId: "", category: "", qty: "", unit: "", rate: "", batchNo: "", expiryDate: "", storageLocation: "Dry store", approvedBy: "" })}>
              <PackagePlus className="h-4 w-4" /> Stock In / Purchase Entry
            </Button>
          </div>
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Stock levels</CardTitle><CardDescription>Current quantity vs reorder point</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            {(data?.ingredients ?? []).slice(0, 8).map((i: any) => (
              <div key={i.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-ink-800">{i.name} <span className="text-xs text-ink-400">({i.unit})</span></span>
                  <span className={`text-xs font-bold ${(i.stock ?? 0) < (i.minStock ?? 10) ? "text-danger" : "text-ink-500"}`}>{formatNumber(i.stock ?? 0)} / {i.minStock ?? 10}</span>
                </div>
                <Progress value={(i.stock / Math.max(i.minStock, i.stock)) * 100} barClassName={(i.stock ?? 0) < (i.minStock ?? 10) ? "bg-danger" : undefined} />
              </div>
            ))}
            {loading && <Skeleton className="h-32 w-full" />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Recent inventory moves</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(data?.transactions ?? []).slice(0, 8).map((t: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-ink-50/60 px-3 py-2">
                <span className="text-ink-700">{t.ingredientName ?? t.ingredientId} <span className="text-xs text-ink-400">{t.type === "ADJUSTMENT" ? (t.qty > 0 ? "entry" : "adjust") : t.type.toLowerCase()}</span></span>
                <span className={`font-semibold ${t.qty > 0 ? "text-success" : "text-danger"}`}>{t.qty > 0 ? "+" : ""}{formatNumber(t.qty)}</span>
              </div>
            ))}
            {loading && <Skeleton className="h-32 w-full" />}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock in / purchase entries</CardTitle>
          <CardDescription>Goods receipts logged with invoice, batch & approval trail.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {(data?.purchaseEntries ?? []).slice(0, 10).map((p: any) => (
            <div key={p.id} className="rounded-xl border border-ink-100 p-3.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-brand-50 px-2 py-0.5 font-mono text-xs font-bold text-brand-700">{p.entryNo}</span>
                <span className="text-xs text-ink-400">{new Date(p.at).toLocaleString()}</span>
                <span className="font-semibold text-ink-900">{p.ingredientName}</span>
                <Badge tone="success">+{formatNumber(p.qty)} {p.unit}</Badge>
                <span className="ml-auto font-display font-bold text-ink-900">{formatNepaliRupees(p.amount)}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-500">
                <span>Supplier: <b className="text-ink-700">{p.supplierName}</b></span>
                {p.invoiceNo && <span>Invoice: <b className="text-ink-700">{p.invoiceNo}</b></span>}
                <span>Rate: <b className="text-ink-700">{formatNepaliRupees(p.rate)}/{p.unit}</b></span>
                <span>Batch: <b className="text-ink-700">{p.batchNo || "—"}</b></span>
                <span>Expiry: <b className="text-ink-700">{p.expiryDate ? new Date(p.expiryDate).toLocaleDateString() : "—"}</b></span>
                <span>Location: <b className="text-ink-700">{p.storageLocation}</b></span>
                <span>Entered: <b className="text-ink-700">{p.enteredBy}</b></span>
                {p.approvedBy && <span>Approved: <b className="text-ink-700">{p.approvedBy}</b></span>}
              </div>
            </div>
          ))}
          {(data?.purchaseEntries ?? []).length === 0 && !loading && (
            <p className="rounded-xl border border-dashed border-ink-200 py-8 text-center text-xs text-ink-400">No purchase entries yet — click “Stock In / Purchase Entry” to record the first goods receipt.</p>
          )}
          {loading && <Skeleton className="h-24 w-full" />}
        </CardContent>
      </Card>

      {entry && (
        <Modal open onClose={() => setEntry(null)} title="Stock In / Purchase Entry" size="lg"
          footer={
            <div className="flex w-full items-center justify-between gap-2">
              <p className="text-xs text-ink-400">
                Total amount <b className="text-ink-800">{formatNepaliRupees(entryAmount)}</b> · stock posts IN and live purchase rate updates.
              </p>
              <div className="flex gap-2">
                <button onClick={() => setEntry(null)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
                <button onClick={submitEntry} disabled={saving} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
                  {saving ? "Saving…" : "Save entry"}
                </button>
              </div>
            </div>
          }>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Supplier *</label>
                <select value={entry.supplierId} onChange={(e) => {
                  const s = (data?.suppliers ?? []).find((x: any) => x.id === e.target.value);
                  setEntry({ ...entry, supplierId: e.target.value, category: s?.category ?? entry.category });
                }} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
                  {(data?.suppliers ?? []).map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} — {s.category}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Invoice / Bill No.</label>
                <input value={entry.invoiceNo} placeholder="e.g. INV-2301" onChange={(e) => setEntry({ ...entry, invoiceNo: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Item *</label>
                <select value={entry.ingredientId} onChange={(e) => {
                  const i2 = (data?.ingredients ?? []).find((x: any) => x.id === e.target.value);
                  setEntry({ ...entry, ingredientId: e.target.value, unit: i2?.unit ?? entry.unit });
                }} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
                  <option value="">Select an item…</option>
                  {(data?.ingredients ?? []).map((i: any) => (
                    <option key={i.id} value={i.id}>{i.name} ({i.unit}) — {formatNumber(i.stock ?? 0)} in stock</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Category</label>
                <select value={entry.category} onChange={(e) => setEntry({ ...entry, category: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
                  {ENTRY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Quantity *</label>
                <input type="number" min={0} step="0.001" value={entry.qty} placeholder="0" onChange={(e) => setEntry({ ...entry, qty: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Unit *</label>
                <select value={entry.unit} onChange={(e) => setEntry({ ...entry, unit: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
                  {ENTRY_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  {!ENTRY_UNITS.includes(entry.unit) && entry.unit && <option value={entry.unit}>{entry.unit}</option>}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Purchase Rate (Rs.) *</label>
                <input type="number" min={0} step="0.01" value={entry.rate} placeholder="0.00" onChange={(e) => setEntry({ ...entry, rate: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
              </div>
            </div>
            <p className="rounded-lg bg-ink-50/70 px-3 py-2 text-xs text-ink-500">
              Total amount: <b className="text-ink-800">{formatNepaliRupees(entryAmount)}</b> = {entry.qty || "0"} × {formatNepaliRupees(Number(entry.rate) || 0)}/unit
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Batch / Lot No.</label>
                <input value={entry.batchNo} placeholder="e.g. B-2024-10" onChange={(e) => setEntry({ ...entry, batchNo: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Expiry Date</label>
                <input type="date" value={entry.expiryDate} onChange={(e) => setEntry({ ...entry, expiryDate: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Storage Location</label>
                <select value={entry.storageLocation} onChange={(e) => setEntry({ ...entry, storageLocation: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
                  {ENTRY_LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Entered By</label>
                <div className="flex h-10 items-center rounded-xl border border-ink-200 bg-ink-50 px-3 text-sm font-semibold text-ink-700">{me}</div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Approved By</label>
                <input value={entry.approvedBy} placeholder="e.g. Sita Adhikari" onChange={(e) => setEntry({ ...entry, approvedBy: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Customers({ rid }: { rid: string }) {
  const { data, loading } = useFetch<{ customers: any[]; count: number }>(`restaurant/customers?restaurantId=${rid}`, "rst-cust");
  const [query, setQuery] = React.useState("");

  const rows = React.useMemo(() => {
    const all = data?.customers ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    const digits = q.replace(/\D/g, "");
    return all.filter((c) => {
      const name = String(c.name ?? "").toLowerCase();
      const phone = String(c.phone ?? "");
      const phoneDigits = phone.replace(/\D/g, "");
      return name.includes(q) || (digits.length > 0 && phoneDigits.includes(digits)) || phone.toLowerCase().includes(q);
    });
  }, [data?.customers, query]);

  const cols: Column<any>[] = [
    { key: "name", header: "Customer", cell: (c) => <span className="font-semibold text-ink-900">{c.name}</span> },
    { key: "phone", header: "Phone", cell: (c) => c.phone || <span className="text-ink-400">?</span> },
    { key: "orders", header: "Orders", cell: (c) => c.orderCount, hideBelow: "md" },
    { key: "spend", header: "Total spend", cell: (c) => formatNepaliRupees(c.totalSpent ?? 0, { compact: true }), hideBelow: "sm" },
    { key: "last", header: "Last order", cell: (c) => <span className="text-xs text-ink-400">{timeAgo(c.lastOrderAt)}</span>, hideBelow: "lg" },
    { key: "status", header: "Status", cell: (c) => <Badge tone={c.active === false ? "neutral" : "success"}>{c.active === false ? "Inactive" : "Active"}</Badge> },
  ];

  return (
    <>
      <SectionHeader title="Customer CRM" sub={`${data?.count ?? 0} customers who ordered from this restaurant`} />
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Customers</CardTitle>
            <CardDescription>
              {query.trim()
                ? `${rows.length} of ${data?.count ?? 0} match${rows.length === 1 ? "" : "es"}`
                : "Search by customer name or phone number"}
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or phone?"
              aria-label="Search customers by name or phone number"
              className="h-10 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <DataTable
            columns={cols}
            rows={rows}
            loading={loading}
            empty={query.trim() ? `No customers match ?${query.trim()}?.` : "No customers yet."}
          />
        </CardContent>
      </Card>
    </>
  );
}
export function Reviews({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<{ reviews: any[]; stats: { avg: number; total: number; breakdown: { star: number; count: number }[]; pending: number } } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [replying, setReplying] = React.useState<string | null>(null);
  const [replyText, setReplyText] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const load = React.useCallback(() => {
    let alive = true;
    setLoading(true);
    apiFetch<typeof data>(`restaurant/reviews?restaurantId=${rid}`)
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

  const reply = async (id: string) => {
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await apiFetch("restaurant/reviews/reply", { method: "POST", body: JSON.stringify({ reviewId: id, text: replyText }) });
      push("Reply published to the review.");
      setReplying(null);
      setReplyText("");
      load();
    } catch {
      push("Could not save the reply (demo API).", "error");
    } finally {
      setSending(false);
    }
  };

  const reviews = data?.reviews ?? [];
  const s = data?.stats;
  return (
    <>
      <SectionHeader title="Reviews & ratings" sub="Customer feedback — reply to build trust" />
      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="lg:col-span-1">
          <CardContent>
            <p className="text-xs font-medium text-ink-500">Average rating</p>
            <p className="mt-1 font-display text-4xl font-bold text-ink-900">{s?.avg ? s.avg.toFixed(1) : "—"}<span className="text-lg text-ink-400">/5</span></p>
            <RatingStars value={s?.avg ?? 0} className="mt-2" />
            <p className="mt-2 text-xs text-ink-400">{s?.total ?? 0} published reviews</p>
            {s?.pending ? <p className="mt-1 text-xs text-amber-600">{s.pending} pending moderation</p> : null}
            <div className="mt-4 space-y-1.5">
              {(s?.breakdown ?? []).map((b: any) => (
                <div key={b.star} className="flex items-center gap-2 text-xs">
                  <span className="w-6 text-ink-500">{b.star}★</span>
                  <Progress value={s?.total ? (b.count / s.total) * 100 : 0} className="h-1.5 flex-1" />
                  <span className="w-5 text-right text-ink-400">{b.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="space-y-3 lg:col-span-3">
          {loading && <Skeleton className="h-64 w-full" />}
          {!loading && reviews.length === 0 && <p className="rounded-xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">No reviews yet.</p>}
          {!loading && reviews.map((r: any) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <RatingStars value={(r.foodRating + (r.restaurantRating ?? r.foodRating)) / 2} />
                  <span className="font-semibold text-ink-900">{r.customerName ?? r.customer}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={r.status === "PENDING" ? "warning" : "success"}>{r.status === "PENDING" ? "Pending" : "Published"}</Badge>
                  <span className="text-xs text-ink-400">{timeAgo(r.at)}</span>
                </div>
              </div>
              <p className="mt-2 text-sm text-ink-700">“{r.comment}”</p>
              <p className="mt-1 font-mono text-[11px] text-ink-300">Order {r.orderId} · Food {r.foodRating}★ · Delivery {r.deliveryRating}★</p>
              {r.reply ? (
                <div className="mt-3 rounded-xl bg-brand-50/70 px-3 py-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-brand-600">Your reply</p>
                  <p className="mt-0.5 text-sm text-ink-700">{r.reply.text}</p>
                  <p className="mt-1 text-[11px] text-ink-400">{timeAgo(r.reply.at)}</p>
                </div>
              ) : replying === r.id ? (
                <div className="mt-3 space-y-2">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={2}
                    placeholder={`Reply to ${r.customerName ?? "this customer"}…`}
                    className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-400"
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { setReplying(null); setReplyText(""); }}>Cancel</Button>
                    <Button size="sm" disabled={sending || !replyText.trim()} onClick={() => reply(r.id)}>{sending ? "Sending…" : "Publish reply"}</Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <Button size="sm" variant="outline" onClick={() => { setReplying(r.id); setReplyText(""); }}>Reply from {rid}</Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

function SectionHeader({ title, sub, extra }: { title: string; sub?: string; extra?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
        {sub && <p className="mt-0.5 text-xs text-ink-400">{sub}</p>}
      </div>
      {extra}
    </div>
  );
}