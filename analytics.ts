import type { FoodailoStore } from "@/lib/mock";
import type {
  AdminKpis,
  AdminAnalytics,
  RestaurantAnalytics,
  DeliveryStats,
  FinanceStats,
  SeriesPoint,
  DataPoint,
  Order,
} from "@/lib/types";
import { intBetween } from "@/lib/mock/random";
import { mulberry32 } from "@/lib/mock/random";

const DAY_MS = 86_400_000;

function startOfDay(offset = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime() + offset * DAY_MS;
}

function inRange(iso: string, from: number, to: number) {
  const t = new Date(iso).getTime();
  return t >= from && t < to;
}

function dayBucket(iso: string, daysBack: number) {
  return Math.floor((startOfDay() - new Date(iso).getTime()) / DAY_MS);
}

export function orderRevenue(o: Order) {
  return o.total;
}

export function adminKpis(store: FoodailoStore): AdminKpis {
  const orders = store.orders;
  const todayFrom = startOfDay();
  const yesterdayFrom = startOfDay(-1);
  const todayOrders = orders.filter((o) => inRange(o.placedAt, todayFrom, Date.now()));
  const yesterdayOrders = orders.filter((o) => inRange(o.placedAt, yesterdayFrom, todayFrom));
  const gmv = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "FAILED").reduce((a, o) => a + orderRevenue(o), 0);
  const todayGmv = todayOrders.reduce((a, o) => a + orderRevenue(o), 0);
  const yestGmv = yesterdayOrders.reduce((a, o) => a + orderRevenue(o), 0);
  const cancelled = orders.filter((o) => o.status === "CANCELLED" || o.status === "FAILED");
  const commission = gmv * 0.1;
  const delivered = orders.filter((o) => o.status === "DELIVERED");
  const avgDelivery = delivered.length
    ? delivered.reduce((a, o) => {
        if (!o.deliveredAt || !o.confirmedAt) return a;
        return a + (new Date(o.deliveredAt).getTime() - new Date(o.confirmedAt).getTime()) / 60000;
      }, 0) / delivered.length
    : 0;

  return {
    totalOrders: orders.length,
    todaysOrders: todayOrders.length,
    gmv,
    foodailoRevenue: commission,
    restaurantRevenue: gmv - commission,
    deliveryRevenue: orders.filter((o) => o.orderType === "DELIVERY").reduce((a, o) => a + o.deliveryFee, 0),
    commission,
    activeRestaurants: store.restaurants.filter((x) => x.status === "APPROVED").length,
    activeRiders: store.riders.filter((x) => x.accepted && x.status !== "SUSPENDED").length,
    activeCustomers: store.usersByRole.CUSTOMER?.length ?? 0,
    cancellationRate: orders.length ? (cancelled.length / orders.length) * 100 : 0,
    avgDeliveryTimeMin: Math.round(avgDelivery),
    avgOrderValue: orders.length ? Math.round(gmv / orders.length) : 0,
  };
}

export function adminAnalytics(store: FoodailoStore): AdminAnalytics {
  const orders = store.orders;
  const days = 14;
  const labels: string[] = [];
  const revenueTrend: SeriesPoint[] = [];
  const orderTrend: SeriesPoint[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const from = startOfDay(-d);
    const to = startOfDay(-d + 1);
    const dayOrders = orders.filter((o) => inRange(o.placedAt, from, to));
    const rev = dayOrders.filter((o) => o.status !== "CANCELLED" && o.status !== "FAILED").reduce((a, o) => a + orderRevenue(o), 0);
    labels.push(new Date(from).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }));
    revenueTrend.push({ label: labels[labels.length - 1], value: Math.round(rev) });
    orderTrend.push({ label: labels[labels.length - 1], value: dayOrders.length });
  }

  const customerGrowth: SeriesPoint[] = [];
  const totalCustomers = Math.max(store.usersByRole.CUSTOMER?.length ?? 0, 8);
  for (let d = days - 1; d >= 0; d--) {
    customerGrowth.push({ label: labels[labels.length - 1 - d] ?? labels[0], value: Math.round(totalCustomers * (1 - d * 0.012)) + intBetween(mulberry32(d + 3), 0, 2) });
  }

  const restaurantLeaderboard = store.restaurants.map((r) => {
    const rOrders = orders.filter((o) => o.restaurantId === r.id);
    return {
      name: r.name,
      orders: rOrders.length,
      gmv: rOrders.filter((o) => o.status !== "CANCELLED" && o.status !== "FAILED").reduce((a, o) => a + orderRevenue(o), 0),
    };
  });
  restaurantLeaderboard.sort((a, b) => b.orders - a.orders);

  const hourDistribution: DataPoint[] = Array.from({ length: 24 }, (_, h) => ({ label: `${h}:00`, value: 0 }));
  for (const o of orders) {
    const h = new Date(o.placedAt).getHours();
    hourDistribution[h].value += 1;
  }

  return {
    revenueTrend,
    orderTrend,
    customerGrowth,
    cityPerformance: [
      { label: "Lalitpur", value: orders.filter((o) => o.deliveryZoneId?.startsWith("zone_1") || o.deliveryZoneId?.startsWith("zone_2") || o.deliveryZoneId?.startsWith("zone_3")).length },
      { label: "Kathmandu", value: orders.filter((o) => o.deliveryZoneId?.startsWith("zone_4") || o.deliveryZoneId?.startsWith("zone_5")).length },
      { label: "Bhaktapur", value: 0 },
      { label: "Pokhara", value: 0 },
      { label: "Chitwan", value: 0 },
    ],
    categoryPerformance: store.foodCategories.map((c) => ({
      label: c.name,
      value: intBetween(mulberry32(c.name.length), 1200, 6800),
    })),
    restaurantLeaderboard,
    hourDistribution,
  };
}

export function restaurantStats(store: FoodailoStore, restId: string): RestaurantAnalytics {
  const orders = store.orders.filter((o) => o.restaurantId === restId);
  const menu = store.menu.filter((m) => m.restaurantId === restId);
  const days = 14;
  const salesTrend: SeriesPoint[] = [];
  const customerRetention: SeriesPoint[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const from = startOfDay(-d);
    const to = startOfDay(-d + 1);
    const dayOrders = orders.filter((o) => inRange(o.placedAt, from, to));
    const rev = dayOrders.filter((o) => o.status !== "CANCELLED" && o.status !== "FAILED").reduce((a, o) => a + orderRevenue(o), 0);
    const label = new Date(from).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    salesTrend.push({ label, value: Math.round(rev) });
    customerRetention.push({ label, value: dayOrders.length });
  }
  const hourDistribution: DataPoint[] = Array.from({ length: 24 }, (_, h) => ({ label: `${h}:00`, value: 0 }));
  for (const o of orders) hourDistribution[new Date(o.placedAt).getHours()].value += 1;

  const topProducts = menu
    .slice()
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 5)
    .map((m) => ({ name: m.name, qty: m.soldCount, revenue: m.soldCount * m.basePrice }));
  const slowProducts = menu
    .slice()
    .sort((a, b) => a.soldCount - b.soldCount)
    .slice(0, 4)
    .map((m) => ({ name: m.name, qty: m.soldCount }));

  const categoryMix: DataPoint[] = store.categories
    .filter((c) => c.restaurantId === restId)
    .map((c) => ({
      label: c.name,
      value: menu.filter((m) => m.categoryId === c.id).reduce((a, m) => a + m.soldCount, 0),
    }));

  return { salesTrend, hourDistribution, topProducts, slowProducts, categoryMix, customerRetention };
}

export function deliveryStats(store: FoodailoStore, restId: string | null): DeliveryStats {
  const orders = (restId ? store.orders.filter((o) => o.restaurantId === restId) : store.orders).filter((o) => o.status === "DELIVERED" || o.status === "CANCELLED" || o.status === "FAILED");
  const delivered = orders.filter((o) => o.status === "DELIVERED");
  let totalMin = 0;
  for (const o of delivered) {
    if (o.confirmedAt && o.deliveredAt) totalMin += (new Date(o.deliveredAt).getTime() - new Date(o.confirmedAt).getTime()) / 60000;
  }
  const cancelled = orders.filter((o) => o.status === "CANCELLED" || o.status === "FAILED");
  return {
    avgDeliveryTimeMin: delivered.length ? Math.round(totalMin / delivered.length) : 0,
    restaurantWaitMin: 7,
    riderWaitMin: 5,
    avgDistanceKm: 3.2,
    cancellationRate: orders.length ? (cancelled.length / orders.length) * 100 : 0,
    failedRate: orders.length ? (orders.filter((o) => o.status === "FAILED").length / orders.length) * 100 : 0,
  };
}

export function financeStats(store: FoodailoStore): FinanceStats {
  const k = adminKpis(store);
  return {
    gmv: k.gmv,
    foodailoRevenue: k.foodailoRevenue,
    restaurantRevenue: k.restaurantRevenue,
    deliveryRevenue: k.deliveryRevenue,
    commissionEarned: k.commission,
    pendingPayout: Math.round(k.restaurantRevenue * 0.06),
    walletLiability: store.wallets.filter((w) => w.ownerType === "CUSTOMER" || w.ownerType === "RIDER").reduce((a, w) => a + w.balance, 0),
  };
}

export function restaurantCustomers(store: FoodailoStore, restaurantId: string) {
  const map = new Map<string, { id: string; name: string; phone: string; createdAt: number; orderCount: number; totalSpent: number; lastOrderAt: number; active: boolean }>();
  const orders = store.orders.filter((o) => o.restaurantId === restaurantId && o.customerName);
  for (const o of orders) {
    const id = o.customerId ?? o.customerName;
    const prev = map.get(id);
    const spendable = o.status !== "CANCELLED" && o.status !== "FAILED";
    map.set(id, {
      id,
      name: o.customerName,
      phone: prev?.phone ?? o.customerPhone ?? "",
      createdAt: prev?.createdAt ?? new Date(o.placedAt).getTime(),
      orderCount: (prev?.orderCount ?? 0) + 1,
      totalSpent: (prev?.totalSpent ?? 0) + (spendable ? o.total : 0),
      lastOrderAt: Math.max(prev?.lastOrderAt ?? 0, new Date(o.placedAt).getTime()),
      active: true,
    });
  }
  const customers = [...map.values()].sort((a, b) => b.totalSpent - a.totalSpent || b.lastOrderAt - a.lastOrderAt);
  return { customers, count: customers.length };
}

export function restaurantFinance(store: FoodailoStore, restaurantId: string) {
  const orders = store.orders.filter((o) => o.restaurantId === restaurantId);
  const gmv = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "FAILED").reduce((a, o) => a + orderRevenue(o), 0);
  const commissionEarned = Math.round(gmv * 0.1);
  const restaurantRevenue = gmv - commissionEarned;
  const pendingPayout = Math.round(restaurantRevenue * 0.06);
  const deliveryRevenue = orders.filter((o) => o.orderType === "DELIVERY").reduce((a, o) => a + o.deliveryFee, 0);
  return { totalOrders: orders.length, gmv, restaurantRevenue, commissionEarned, pendingPayout, deliveryRevenue };
}

export function riderStats(store: FoodailoStore, riderId: string) {
  const rider = store.riders.find((x) => x.id === riderId);
  const deliveries = store.orders.filter((o) => o.riderId === riderId);
  const weeklyEarnings = deliveries
    .filter((o) => o.status === "DELIVERED" && dayBucket(o.placedAt, 7) < 7)
    .reduce((a) => a, rider?.weeklyEarnings ?? 0);
  return { rider, deliveries, weeklyEarnings };
}

export function customerStats(store: FoodailoStore, customerId: string) {
  const orders = store.orders.filter((o) => o.customerId === customerId);
  const active = orders.filter((o) => ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(o.status));
  const totalSpent = orders.filter((o) => o.status === "DELIVERED").reduce((a, o) => a + o.total, 0);
  const points = Math.round(totalSpent / 100);
  return { orders, active, totalSpent, points };
}

export function corporateStats(store: FoodailoStore, corpId: string) {
  const account = store.corporateAccounts.find((c) => c.id === corpId);
  const employees = store.corporateEmployees.filter((e) => e.corporateId === corpId);
  const invoices = store.corporateInvoices.filter((i) => i.corporateId === corpId);
  const orders = store.orders.filter((o) => o.orderType === "CORPORATE" && (o.corporateId ?? "corp_1") === corpId);
  const monthlySpend = invoices.reduce((a, i) => a + i.amount, 0);
  const orderSpend = orders.reduce((a, o) => a + o.total, 0);
  const avgMeal = orders.length ? Math.round(orders.reduce((a, o) => a + o.total, 0) / orders.length) : 420;
  const dailyLimit = account?.mealLimitPerDay ?? 400;
  const remaining = (account?.budgetMonthly ?? 0) - orderSpend;
  return { account, employees, invoices, orders, monthlySpend, avgMeal, dailyLimit, remaining };
}

export function adminSeries(store: FoodailoStore) {
  return adminAnalytics(store);
}

export function restaurantOrders(store: FoodailoStore, restId: string) {
  return store.orders.filter((o) => o.restaurantId === restId);
}

export function customerOrders(store: FoodailoStore, customerId: string) {
  return store.orders.filter((o) => o.customerId === customerId);
}