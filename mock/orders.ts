import type { Order, MenuItem, OrderStatus, OrderEvent, Payment, DeliveryZone, User } from "@/lib/types";
import { mulberry32, pick, intBetween } from "./random";

const CUSTOMER_NAMES = [
  { id: "u_cust1", name: "Demo Customer", phone: "+977 9800000001" },
  { id: "u_cust2", name: "Sujana Thapa", phone: "+977 9800000002" },
  { id: "u_cust3", name: "Rabin Shrestha", phone: "+977 9800000003" },
  { id: "u_cust4", name: "Anisha Gurung", phone: "+977 9800000004" },
  { id: "u_cust5", name: "Bikash KC", phone: "+977 9800000005" },
  { id: "u_cust6", name: "Pratik Maharjan", phone: "+977 9800000006" },
  { id: "u_cust7", name: "Mina Rai", phone: "+977 9800000007" },
  { id: "u_cust8", name: "Dinesh Adhikari", phone: "+977 9800000008" },
];

// Customers who HAVE ordered here before, but only in the 21–30 day window. They power
// the Marketing Center "win back lapsed diners" segments.
const LAPSED_NAMES = [
  { id: "u_cust9", name: "Sita Pokharel", phone: "+977 9800000009" },
  { id: "u_cust10", name: "Keshav Bhattarai", phone: "+977 9800000010" },
  { id: "u_cust11", name: "Binita Karki", phone: "+977 9800000011" },
  { id: "u_cust12", name: "Rajan Shrestha", phone: "+977 9800000012" },
  { id: "u_cust13", name: "Laxmi Maharjan", phone: "+977 9800000013" },
  { id: "u_cust14", name: "Subash Poudel", phone: "+977 9800000014" },
  { id: "u_cust15", name: "Anju Shakya", phone: "+977 9800000015" },
  { id: "u_cust16", name: "Dipak Lama", phone: "+977 9800000016" },
  { id: "u_cust17", name: "Puja Rana", phone: "+977 9800000017" },
  { id: "u_cust18", name: "Hari Giri", phone: "+977 9800000018" },
  { id: "u_cust19", name: "Sneha Bajracharya", phone: "+977 9800000019" },
  { id: "u_cust20", name: "Ramesh Niroula", phone: "+977 9800000020" },
];

const RIDERS = [
  { id: "rdr_1", name: "Demo Rider" },
  { id: "rdr_2", name: "Suresh Tamang" },
  { id: "rdr_3", name: "Kiran Bhandari" },
  { id: "rdr_4", name: "Prakash Malla" },
  { id: "rdr_5", name: "Sunita Limbu" },
  { id: "rdr_6", name: "Govinda Shrestha" },
];

const AREAS = [
  "Bhaisepati, Lalitpur",
  "Sankhamul, Lalitpur",
  "Jhamsikhel, Lalitpur",
  "Patan Durbar Square, Lalitpur",
  "Kupondole, Lalitpur",
  "Baneshwor, Kathmandu",
  "New Baneshwor, Kathmandu",
  "Maitidevi, Kathmandu",
];

const PAYMETHODS = ["Cash on Delivery", "Foodailo Wallet", "Card", "Corporate Wallet"];
const ORDER_TYPES = ["DELIVERY", "DELIVERY", "DELIVERY", "DELIVERY", "TAKEAWAY", "CORPORATE"] as const;

export interface OrderGenerationOptions {
  restaurants: { id: string; name: string; deliveryFee: number }[];
  menuByRestaurant: Map<string, MenuItem[]>;
  zones: DeliveryZone[];
  activeNow: number;
}

function makeEvent(id: string, from: OrderStatus, to: OrderStatus, at: string, note?: string): OrderEvent {
  return { id, from, to, at, note };
}

export function generateOrders(opts: OrderGenerationOptions): { orders: Order[]; payments: Payment[] } {
  const rand = mulberry32(424242);
  const orders: Order[] = [];
  const payments: Payment[] = [];
  const menuFor = opts.menuByRestaurant;

  let orderSeq = 0;

  const buildOrderItems = (restId: string, scale: number) => {
    const menu = menuFor.get(restId) ?? [];
    const lines = [];
    const count = intBetween(rand, 1, 3);
    let subtotal = 0;
    for (let i = 0; i < count; i++) {
      const item = pick(rand, menu);
      const qty = pick(rand, [1, 1, 1, 2, 2]);
      const useLarge = rand() > 0.6;
      const unit = item.basePrice + (useLarge ? Math.round(item.basePrice * 0.28) : 0);
      const total = unit * qty;
      subtotal += total;
      lines.push({
        itemId: item.id,
        name: item.name,
        qty,
        unitPrice: unit,
        lineTotal: total,
        variation: useLarge ? "Large" : "Regular",
        addons: rand() > 0.7 ? [pick(rand, ["Extra Cheese", "Extra Chutney"])] : [],
      });
    }
    const deliveryFee = opts.restaurants.find((x) => x.id === restId)?.deliveryFee ?? 40;
    const discount = rand() > 0.82 ? Math.round(subtotal * 0.15) : 0;
    const serviceFee = subtotal > 500 ? 20 : 10;
    return { lines, subtotal, deliveryFee, discount, serviceFee, total: subtotal + deliveryFee + serviceFee - discount };
  };

  const pushOrder = (rest: { id: string; name: string; deliveryFee: number }, dayOffset: number, hour: number, minuteOffset: number) => {
    orderSeq += 1;
    const id = `ORD-${(1100 + orderSeq * 7).toString()}`;
    const placed = new Date(Date.now() - dayOffset * 86_400_000);
    placed.setHours(hour, minuteOffset, intBetween(rand, 0, 59), 0);
    const placedAt = placed.toISOString();

    const cust = dayOffset >= 21 && rand() < 0.6 ? pick(rand, LAPSED_NAMES) : pick(rand, CUSTOMER_NAMES);
    const rider = pick(rand, RIDERS);
    const orderType = pick(rand, ORDER_TYPES) as Order["orderType"];
    const paymentMethod = pick(rand, PAYMETHODS);

    const items = buildOrderItems(rest.id, 1);
    const deliveredMinute = intBetween(rand, 25, 55);
    const confirmedAt = new Date(placed.getTime() + 2 * 60_000).toISOString();
    const deliveredAt = new Date(placed.getTime() + deliveredMinute * 60_000).toISOString();
    const readyAt = new Date(placed.getTime() + intBetween(rand, 12, 22) * 60_000).toISOString();
    const pickedAt = new Date(placed.getTime() + intBetween(rand, 16, 26) * 60_000).toISOString();
    const night = hour >= 22 || hour < 6;

    const flow: OrderStatus[] =
      orderType === "TAKEAWAY"
        ? ["PENDING", "CONFIRMED", "PREPARING", "READY"]
        : ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY", "DELIVERED"];

    // Past days: fully delivered or cancelled occasionally. Today: mix of active statuses.
    const isToday = dayOffset === 0;
    const cancelled = !isToday && rand() > 0.94 && !night;
    let status: OrderStatus = "DELIVERED";
    const events: OrderEvent[] = [];

    if (cancelled) {
      status = rand() > 0.5 ? "CANCELLED" : "FAILED";
      events.push(makeEvent(`ev_${orderSeq}_1`, "PENDING", "CONFIRMED", confirmedAt));
      events.push(
        makeEvent(`ev_${orderSeq}_2`, "CONFIRMED", status, new Date(placed.getTime() + 9 * 60_000).toISOString(), "Customer cancelled before preparation"),
      );
    } else if (isToday) {
      const activePool = dayFractionActive(placed.getTime());
      status = pick(rand, activePool);
      const idx = flow.indexOf(status);
      const stepTimes = flow.map((s, i) => {
        if (i === 0) return placedAt;
        if (i === 1) return confirmedAt;
        if (s === "DELIVERED") return deliveredAt;
        return new Date(placed.getTime() + i * 6 * 60_000).toISOString();
      });
      for (let i = 0; i <= idx; i++) {
        events.push(makeEvent(`ev_${orderSeq}_${i + 1}`, i === 0 ? "PENDING" : flow[i - 1], flow[i], stepTimes[i]));
      }
    } else {
      const idx = flow.length - 1;
      events.push(
        makeEvent(`ev_${orderSeq}_1`, "PENDING", "CONFIRMED", confirmedAt),
        makeEvent(`ev_${orderSeq}_2`, "CONFIRMED", "PREPARING", new Date(placed.getTime() + 7 * 60_000).toISOString()),
        makeEvent(`ev_${orderSeq}_3`, "PREPARING", "READY", readyAt),
        ...(orderType !== "TAKEAWAY"
          ? [
              makeEvent(`ev_${orderSeq}_4`, "READY", "RIDER_ASSIGNED", new Date(new Date(readyAt).getTime() + 2 * 60_000).toISOString(), `Rider ${rider.name} assigned`),
              makeEvent(`ev_${orderSeq}_5`, "RIDER_ASSIGNED", "PICKED_UP", pickedAt),
              makeEvent(`ev_${orderSeq}_6`, "PICKED_UP", "ON_THE_WAY", new Date(new Date(pickedAt).getTime() + 3 * 60_000).toISOString()),
              makeEvent(`ev_${orderSeq}_7`, "ON_THE_WAY", "DELIVERED", deliveredAt),
            ]
          : [makeEvent(`ev_${orderSeq}_4`, "READY", "DELIVERED", deliveredAt, "Handed to customer at counter")]),
      );
      void idx;
    }

    const total = items.total;
    const order: Order = {
      id,
      restaurantId: rest.id,
      restaurantName: rest.name,
      customerId: cust.id,
      customerName: cust.name,
      customerPhone: cust.phone,
      riderId: status === "DELIVERED" || ["RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(status) ? rider.id : status === "READY" && orderType === "DELIVERY" ? null : null,
      riderName: status === "DELIVERED" || ["RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(status) ? rider.name : null,
      status,
      items: items.lines,
      itemSubtotal: items.subtotal,
      deliveryFee: orderType === "DELIVERY" ? items.deliveryFee : orderType === "TAKEAWAY" ? 0 : items.deliveryFee,
      serviceFee: items.serviceFee,
      discount: items.discount,
      couponId: null,
      total,
      paymentMethod,
      paymentStatus: status === "CANCELLED" || status === "FAILED" ? "REFUNDED" : status === "DELIVERED" || ["READY"].includes(status) ? "PAID" : "PENDING",
      orderType,
      tableNo: orderType === "TAKEAWAY" ? null : null,
      kitchenDelayedAt: null,
      deliveryAddress: orderType === "DELIVERY" ? pick(rand, AREAS) : null,
      deliveryZoneId: orderType === "DELIVERY" ? pick(rand, opts.zones).id : null,
      placedAt,
      confirmedAt,
      deliveredAt: status === "DELIVERED" ? deliveredAt : null,
      note: rand() > 0.85 ? "No onion please, extra chutney." : null,
      events,
      riderRating: status === "DELIVERED" ? (rand() > 0.12 ? intBetween(rand, 4, 5) : intBetween(rand, 3, 4)) : null,
      restaurantRating: status === "DELIVERED" ? (rand() > 0.18 ? intBetween(rand, 4, 5) : intBetween(rand, 3, 4)) : null,
    };

    orders.push(order);

    payments.push({
      id: `pay_${orderSeq}`,
      orderId: id,
      method: paymentMethod,
      amount: total,
      status: order.paymentStatus,
      gateway: paymentMethod === "Foodailo Wallet" ? "Foodailo Wallet" : paymentMethod === "Card" ? "Bank Card Gateway (architectured)" : "COD",
      at: placedAt,
    });
  };

  // Generate 30 days of order volume per restaurant (>=21 days backs the marketing win-back segments).
  for (const rest of opts.restaurants) {
    for (let day = 29; day >= 0; day--) {
      const date = new Date(Date.now() - day * 86_400_000);
      const dow = date.getDay();
      const weekend = dow === 0 || dow === 6 ? 1 : 0;
      const bonus =
        rest.name === "Foodailo Kitchen" ? 5 :
        rest.name.includes("Patan") ? 2 :
        rest.name.includes("Jawalakhel") ? 1 :
        rest.name.includes("Baneshwor") ? -2 :
        rest.name === "Kathmandu Momo House" ? 3 : 0;
      const baseCount = 10 + weekend * 7 + bonus;
      const count = intBetween(rand, baseCount - 3, baseCount + 5);
      for (let i = 0; i < count; i++) {
        const hour = pick(rand, [8, 9, 12, 12, 13, 13, 14, 18, 19, 19, 20, 20, 21, 22]);
        pushOrder(rest, day, hour, intBetween(rand, 0, 59));
      }
    }
  }

  // A few pinned "live" orders right now for the NutritionKitchen demo view
  for (const rest of opts.restaurants.slice(0, 2)) {
    const now = Date.now();
    const pins: OrderStatus[] = ["PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP"];
    for (const st of pins) {
      orderSeq += 1;
      const id = `ORD-${(1100 + orderSeq * 7).toString()}`;
      const placedAt = new Date(now - intBetween(rand, 4, 18) * 60_000).toISOString();
      const cust = pick(rand, CUSTOMER_NAMES);
      const rider = pick(rand, RIDERS);
      const items = buildOrderItems(rest.id, 1);
      const idx = ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY", "DELIVERED"].indexOf(st);
      const flow: OrderStatus[] = ["PENDING", "CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP"];
      const evs: OrderEvent[] = [];
      for (let i = 0; i <= idx; i++) {
        evs.push(makeEvent(`ev_${orderSeq}_${i + 1}`, i === 0 ? "PENDING" : flow[i - 1], flow[i], new Date(now - (idx - i) * intBetween(rand, 2, 5) * 60_000).toISOString()));
      }
      const status: OrderStatus = st;
      orders.push({
        id,
        restaurantId: rest.id,
        restaurantName: rest.name,
        customerId: cust.id,
        customerName: cust.name,
        customerPhone: cust.phone,
        riderId: ["RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(st) ? rider.id : null,
        riderName: ["RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"].includes(st) ? rider.name : null,
        status,
        items: items.lines,
        itemSubtotal: items.subtotal,
        deliveryFee: items.deliveryFee,
        serviceFee: items.serviceFee,
        discount: items.discount,
        couponId: null,
        total: items.total,
        paymentMethod: pick(rand, PAYMETHODS),
        paymentStatus: "PENDING",
        orderType: "DELIVERY",
        tableNo: null,
        kitchenDelayedAt: null,
        deliveryAddress: pick(rand, AREAS),
        deliveryZoneId: pick(rand, opts.zones).id,
        placedAt,
        confirmedAt: new Date(now - intBetween(rand, 6, 16) * 60_000).toISOString(),
        deliveredAt: null,
        note: null,
        events: evs,
        riderRating: null,
        restaurantRating: null,
      });
    }
  }

  orders.sort((a, b) => (a.placedAt < b.placedAt ? 1 : -1));
  return { orders, payments };
}

function dayFractionActive(placedMs: number) {
  const h = new Date(placedMs).getHours();
  const pools: Record<number, OrderStatus[]> = {
    8: ["PENDING", "PREPARING", "READY", "PICKED_UP", "ON_THE_WAY", "DELIVERED"],
    9: ["PENDING", "PREPARING", "DELIVERED"],
    12: ["PREPARING", "READY", "RIDER_ASSIGNED", "DELIVERED"],
    13: ["PREPARING", "READY", "DELIVERED"],
    14: ["PREPARING", "DELIVERED"],
    18: ["CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"],
    19: ["PENDING", "PREPARING", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY"],
    20: ["PENDING", "CONFIRMED", "PREPARING", "READY", "DELIVERED"],
    21: ["PENDING", "PREPARING", "READY", "ON_THE_WAY"],
    22: ["PENDING", "PREPARING", "ON_THE_WAY"],
  };
  return pools[h] ?? ["PREPARING", "DELIVERED"];
}