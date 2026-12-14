import type {
  Rider,
  DeliveryZone,
  Coupon,
  LoyaltyLevel,
  LoyaltyAccount,
  LoyaltyTransaction,
  CorporateAccount,
  CorporateEmployee,
  CorporateInvoice,
  Review,
  SupportTicket,
  Notification,
  AuditLog,
  SubscriptionPlan,
  Subscription,
  RestaurantApplication,
  RiderApplication,
  RestaurantStaff,
  StaffRole,
  StaffAttendanceRecord,
  AttendanceStatus,
  LeaveRequest,
  RestaurantDocument,
  RestaurantExpense,
  Supplier,
  Ingredient,
  InventoryTransaction,
  PurchaseOrder,
  PurchaseOrderItem,
  MarketingCampaign,
  MarketingTemplate,
  ReviewInvite,
  Order,
  Wallet,
  WalletTransaction,
  Reservation,
  ReservationStatus,
  Settlement,
  NotificationPrefs,
  NotificationPrefsRow,
  NotificationChannel,
  Restaurant,
  RestaurantPartnerAccount,
  AttendancePolicy,
} from "@/lib/types";
import { NOTIFICATION_TYPE_KEYS } from "@/lib/types";
import { mulberry32, intBetween, daysAgo, hoursAgo, daysAhead, minutesAgo, pick } from "./random";

export function buildRiders(): Rider[] {
  const r = mulberry32(99);
  const names = ["Demo Rider", "Suresh Tamang", "Kiran Bhandari", "Prakash Malla", "Sunita Limbu", "Govinda Shrestha"];
  const vehicles = [
    { vehicle: "Honda Dio", plate: "Ba 4 Pa 5521" },
    { vehicle: "Yamaha FZ", plate: "Ba 5 Kha 9813" },
    { vehicle: "Hero Splendor", plate: "Ba 3 Ga 2234" },
    { vehicle: "Bicycle (E-Cargo)", plate: "—" },
    { vehicle: "TVS NTorq", plate: "Lalitpur 1 Ja 7712" },
    { vehicle: "Pulsar 150", plate: "Ba 2 Chha 3308" },
  ];
  return names.map((name, i) => ({
    id: `rdr_${i + 1}`,
    userId: `u_rdr${i + 1}`,
    name,
    phone: `+977 980000020${i + 1}`,
    city: i % 2 ? "Kathmandu" : "Lalitpur",
    vehicle: vehicles[i].vehicle,
    plateNumber: vehicles[i].plate,
    status: i < 3 ? "ONLINE" : i === 3 ? "ON_DELIVERY" : "OFFLINE",
    rating: 0,
    accepted: i < 4,
    deliveriesCompleted: intBetween(r, 120, 1400),
    ratingAvg: intBetween(r, 440, 500) / 100,
    earningsToday: intBetween(r, 900, 2600),
    deliveriesToday: intBetween(r, 3, 9),
    onlineMinutesToday: intBetween(r, 120, 420),
    acceptanceRate: intBetween(r, 78, 98),
    completionRate: intBetween(r, 90, 100),
    weeklyEarnings: intBetween(r, 6000, 14000),
  }));
}

export function buildZones(): DeliveryZone[] {
  return [
    { id: "zone_1", city: "Lalitpur", zone: "Sankhamul", minKm: 0, maxKm: 2, deliveryFee: 30, minOrder: 150, freeDeliveryAbove: 600, active: true },
    { id: "zone_2", city: "Lalitpur", zone: "Jhamsikhel", minKm: 2, maxKm: 4, deliveryFee: 50, minOrder: 150, freeDeliveryAbove: 800, active: true },
    { id: "zone_3", city: "Lalitpur", zone: "Kupondole", minKm: 4, maxKm: 6, deliveryFee: 70, minOrder: 200, freeDeliveryAbove: 1000, active: true },
    { id: "zone_4", city: "Kathmandu", zone: "Baneshwor", minKm: 0, maxKm: 2, deliveryFee: 35, minOrder: 150, freeDeliveryAbove: 600, active: true },
    { id: "zone_5", city: "Kathmandu", zone: "Maitidevi", minKm: 2, maxKm: 4, deliveryFee: 55, minOrder: 150, freeDeliveryAbove: 800, active: true },
    { id: "zone_6", city: "Kathmandu", zone: "New Road", minKm: 4, maxKm: 6, deliveryFee: 75, minOrder: 200, freeDeliveryAbove: 1000, active: false },
  ];
}

export function buildCoupons(): Coupon[] {
  return [
    { id: "cpn_1", code: "WELCOME30", title: "Welcome — Rs. 30 off first order", type: "FIXED", value: 30, maxDiscount: 30, minOrder: 99, usageLimit: 100000, usedCount: 1843, startAt: daysAgo(200), endAt: daysAhead(160), active: true, restaurantId: null, zoneId: null },
    { id: "cpn_2", code: "MOMO10", title: "10% off at all momo restaurants", type: "PERCENT", value: 10, maxDiscount: 100, minOrder: 250, usageLimit: 5000, usedCount: 412, startAt: daysAgo(10), endAt: daysAhead(20), active: true, restaurantId: "rst_2", zoneId: null },
    { id: "cpn_3", code: "FREEDEL", title: "Free delivery on orders above Rs. 600", type: "FREE_DELIVERY", value: 0, maxDiscount: null, minOrder: 600, usageLimit: 2000, usedCount: 896, startAt: daysAgo(5), endAt: daysAhead(15), active: true, restaurantId: null, zoneId: "zone_1" },
    { id: "cpn_4", code: "BIRYANI20", title: "Rs. 20 off Sankhamul Biryani", type: "FIXED", value: 20, maxDiscount: 20, minOrder: 399, usageLimit: 1000, usedCount: 96, startAt: daysAgo(3), endAt: daysAhead(10), active: true, restaurantId: "rst_4", zoneId: null },
  ];
}

export function buildLoyalty(): { levels: LoyaltyLevel[]; accounts: LoyaltyAccount[]; txns: LoyaltyTransaction[] } {
  const levels: LoyaltyLevel[] = [
    { id: "lv_member", name: "Member", minPoints: 0, benefit: "Earn 1 point per Rs. 10 spent on your orders", color: "#9CA3AF" },
    { id: "lv_silver", name: "Silver", minPoints: 500, benefit: "1.5 points per Rs. 10 + occasional coupons", color: "#94A3B8" },
    { id: "lv_gold", name: "Gold", minPoints: 2000, benefit: "2 points per Rs. 10 + free delivery twice a month", color: "#F59E0B" },
    { id: "lv_premium", name: "Premium", minPoints: 5000, benefit: "3 points per Rs. 10, priority support, exclusive offers", color: "#FF6B00" },
  ];
  const seededPoints: Array<[string, number]> = [
    ["u_cust1", 740],
    ["u_cust2", 235],
    ["u_cust3", 1180],
    ["u_cust4", 60],
    ["u_cust5", 410],
    ["u_cust6", 2200],
    ["u_cust7", 95],
    ["u_cust8", 305],
  ];
  const accounts: LoyaltyAccount[] = seededPoints.map(([ownerId, points], i) => ({
    id: `lac_${i + 1}`,
    ownerId,
    points,
    levelId: points >= 5000 ? "lv_premium" : points >= 2000 ? "lv_gold" : points >= 500 ? "lv_silver" : "lv_member",
    lifetimePoints: points,
  }));
  const txns: LoyaltyTransaction[] = seededPoints.map(([ownerId, points], i) => ({
    id: `ltx_s${i + 1}`,
    accountId: `lac_${i + 1}`,
    points,
    label: "Points carried over from previous orders",
    at: daysAgo(3 + i),
    type: "EARN",
    refId: null,
  }));
  return { levels, accounts, txns };
}

export function buildCorporate() {
  const accounts: CorporateAccount[] = [
    {
      id: "corp_1",
      company: "Nepal Digital Pvt Ltd",
      contactName: "Demo Corporate Admin",
      email: "demo.corporate@foodailo.test",
      phone: "+977 9800000301",
      city: "Lalitpur",
      employees: 42,
      budgetMonthly: 400000,
      mealLimitPerDay: 500,
      invoiceDay: 1,
      status: "ACTIVE",
      spent: 274190,
    },
    {
      id: "corp_2",
      company: "Himalayan Ventures",
      contactName: "Sachin Joshi",
      email: "finance@himalayanventures.test",
      phone: "+977 9800000302",
      city: "Kathmandu",
      employees: 18,
      budgetMonthly: 150000,
      mealLimitPerDay: 450,
      invoiceDay: 5,
      status: "ACTIVE",
      spent: 88340,
    },
    {
      id: "corp_3",
      company: "Patan Impact Foundation",
      contactName: "Maya Shrestha",
      email: "office@patanimpact.test",
      phone: "+977 9800000303",
      city: "Lalitpur",
      employees: 9,
      budgetMonthly: 65000,
      mealLimitPerDay: 400,
      invoiceDay: 10,
      status: "PENDING",
      spent: 0,
    },
  ];

  const depts = ["Engineering", "Design", "Sales", "Operations", "Finance"];
  const rand = mulberry32(55);
  const employees: CorporateEmployee[] = [];
  for (const acct of accounts) {
    for (let i = 0; i < acct.employees && i < 6; i++) {
      employees.push({
        id: `ce_${acct.id}_${i + 1}`,
        corporateId: acct.id,
        name: pickNames(rand, i),
        email: `emp${i + 1}@${acct.company.toLowerCase().replace(/[^a-z]+/g, "")}.test`,
        department: depts[i % depts.length],
        dailyBudget: acct.mealLimitPerDay,
        status: "ACTIVE",
      });
    }
  }

  const invoices: CorporateInvoice[] = accounts.map((a, i) => ({
    id: `inv_${i + 1}`,
    corporateId: a.id,
    company: a.company,
    period: monthLabel(i),
    amount: Math.round((a.budgetMonthly * intBetween(rand, 55, 78)) / 100),
    status: i === 2 ? "SENT" : i === 0 ? "PAID" : "PAID",
    dueAt: daysAhead(20 - i * 5),
  }));

  return { accounts, employees, invoices };
}

function pickNames(rand: () => number, i: number) {
  const n = ["Sujana Thapa", "Bikash Shrestha", "Anisha Gurung", "Rabin KC", "Mina Rai", "Pratik Maharjan", "Dinesh Adhikari", "Sunita Limbu"];
  return n[(i + Math.floor(rand() * 2)) % n.length];
}

function monthLabel(offset: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - offset);
  return d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function buildReviews(): Review[] {
  const r = mulberry32(31);
  const comments = [
    "Momo were fresh and the jhol was fantastic. Packing was clean.",
    "Fast delivery and food arrived hot. Will order again.",
    "Portion felt small for the price but taste was great.",
    "Restaurant forgot extra chutney but overall good experience.",
    "Really liked the ordering flow. Tracking was accurate.",
    "Delivery was a bit slow at dinner rush, food still tasty.",
    "One of the best biryanis in Lalitpur. Recommend the egg biryani.",
    "Burger and fries were perfect. QR table ordering worked well.",
  ];
  const names = ["Sujana Thapa", "Rabin Shrestha", "Anisha Gurung", "Bikash KC", "Mina Rai", "Pratik Maharjan"];
  const restIds = ["rst_1", "rst_2", "rst_3", "rst_4", "rst_5"];
  const list: Review[] = [];
  let seq = 0;
  for (const rid of restIds) {
    for (let i = 0; i < 5; i++) {
      seq += 1;
      const status = r() > 0.8 ? "PENDING" : "PUBLISHED";
      list.push({
        id: `rev_${seq}`,
        orderId: `ORD-${9000 + seq}`,
        restaurantId: rid,
        customerId: null,
        customerName: names[i % names.length],
        foodRating: intBetween(r, 3, 5),
        restaurantRating: intBetween(r, 3, 5),
        deliveryRating: intBetween(r, 3, 5),
        comment: comments[Math.floor(r() * comments.length)],
        status,
        at: daysAgo(intBetween(r, 0, 10)),
        reply: r() > 0.75 ? { text: `Thanks ${names[i % names.length]}! We will share this with our team — ${["come back soon", "see you next time", "glad you enjoyed it"][Math.floor(r() * 3)]}.`, at: hoursAgo(intBetween(r, 2, 20)) } : null,
      });
    }
  }
  return list;
}

export function buildTickets(): SupportTicket[] {
  const r = mulberry32(7);
  const cats = ["Order", "Payment", "Restaurant", "Rider", "Refund", "Account", "Technical", "Other"];
  const subs = [
    "Order arrived late",
    "Charge not showing",
    "Restaurant unresponsive",
    "Rider marked delivered too early",
    "Refund request",
    "Login issue",
    "Coupon not applied",
    "Wrong item delivered",
  ];
  const statuses: SupportTicket["status"][] = ["OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING", "RESOLVED", "CLOSED"];
  const list: SupportTicket[] = [];
  for (let i = 0; i < 10; i++) {
    const openLikes = ["Re: order refund", "My order was late again", "Double charge on ORD-1022", "Rider issue"];
    list.push({
      id: `tkt_${i + 1}`,
      category: cats[i % cats.length],
      subject: subs[i % subs.length],
      description: i < 4 ? `${openLikes[i % openLikes.length]} — can you please look into this? It happened after my last order.` : "Can you please look into this? It happened after my last order.",
      customerName: i === 0 ? "Demo Customer" : pickNames(r as () => number, i),
      customerId: i === 0 ? "u_cust1" : null,
      status: statuses[i % statuses.length],
      priority: i % 4 === 0 ? "HIGH" : i % 2 ? "MEDIUM" : "LOW",
      replies:
        i === 0
          ? [
              { author: "Demo Customer", text: "It happened after my last order — the money never came back.", at: daysAgo(1) },
              { author: "Foodailo team", text: "Thanks for flagging this. Refund of Rs. 892 was initiated — it lands in 3–5 business days.", at: hoursAgo(20) },
            ]
          : i === 1
            ? [{ author: "Foodailo team", text: "We've assigned Anisha to your ticket and she's on it.", at: hoursAgo(6) }]
            : [],
      createdAt: daysAgo(i),
      updatedAt: hoursAgo(i + 1),
    });
  }
  return list;
}

export function buildNotifications(): Notification[] {
  return [
    { id: "ntf_1", userId: "u_cust1", title: "Order confirmed", body: "Your order ORD-1182 from Kathmandu Momo House is being prepared.", channel: ["IN_APP", "PUSH"], read: false, at: hoursAgo(1), link: "/dashboard/customer?tab=orders", type: "new_order" },
    { id: "ntf_2", userId: "u_cust1", title: "Rider assigned", body: "Suresh is on the way to pick up your order.", channel: ["IN_APP"], read: false, at: hoursAgo(1), link: "/dashboard/customer?tab=orders" },
    { id: "ntf_3", userId: "u_cust1", title: "New coupon for you", body: "Code WELCOME30 — Rs. 30 off your next order.", channel: ["IN_APP", "SMS"], read: true, at: hoursAgo(26), link: "/dashboard/customer?tab=coupons", type: "promotion_ending" },
    { id: "ntf_4", userId: "u_cust1", title: "Points earned", body: "+22 Foodailo Points from your last order.", channel: ["IN_APP"], read: true, at: daysAgo(2), link: "/dashboard/customer?tab=points" },
    { id: "ntf_5", userId: "u_admin", title: "New support ticket", body: "tkt_4 — Rider marked delivered too early.", channel: ["IN_APP"], read: false, at: hoursAgo(3), link: "/dashboard/admin?tab=support" },
    { id: "ntf_6", userId: "u_admin", title: "Payout due today", body: "Rs. 148,220 is scheduled for the monthly restaurant payout batch.", channel: ["IN_APP", "EMAIL"], read: false, at: hoursAgo(8), link: "/dashboard/admin?tab=finance", type: "settlement" },
    { id: "ntf_7", userId: "u_rst1", title: "New reservation", body: "Party of 4 booked a table for dinner tonight.", channel: ["IN_APP"], read: false, at: hoursAgo(2), link: "/dashboard/restaurant?tab=reservations", type: "new_order" },
    // Restaurant owner feed — every notification type with its delivery channels.
    { id: "ntf_8", userId: "u_rst1", title: "New order ORD-6254", body: "Steam Momos × 6 + Thukpa × 2 — table 3, dine-in.", channel: ["IN_APP", "PUSH", "SMS"], read: false, at: minutesAgo(6), link: "/dashboard/restaurant?tab=orders", type: "new_order" },
    { id: "ntf_9", userId: "u_rst1", title: "Order ORD-5091 cancelled", body: "Customer cancelled Chhoila platter before prep started.", channel: ["IN_APP", "PUSH"], read: false, at: minutesAgo(41), link: "/dashboard/restaurant?tab=orders", type: "order_cancelled" },
    { id: "ntf_10", userId: "u_rst1", title: "Payment received", body: "Rs. 1,240 captured for ORD-6254 (Foodailo Wallet).", channel: ["IN_APP", "PUSH", "EMAIL"], read: false, at: minutesAgo(9), link: "/dashboard/restaurant?tab=finance", type: "payment" },
    { id: "ntf_11", userId: "u_rst1", title: "Settlement credited", body: "Rs. 96,540 settled to your bank for last week's orders.", channel: ["IN_APP", "EMAIL"], read: false, at: hoursAgo(5), link: "/dashboard/restaurant?tab=settlements", type: "settlement" },
    { id: "ntf_12", userId: "u_rst1", title: "Low stock — Besan", body: "Besan is at 1.2 kg, below the 2 kg threshold. Reorder now.", channel: ["IN_APP", "PUSH", "SMS"], read: false, at: hoursAgo(3), link: "/dashboard/restaurant?tab=wastage", type: "low_stock" },
    { id: "ntf_13", userId: "u_rst1", title: "Chicken breast +12%", body: "Your supplier updated purchase price from Rs. 340 to Rs. 380/kg.", channel: ["IN_APP", "PUSH"], read: true, at: daysAgo(1), link: "/dashboard/restaurant?tab=purchasing", type: "price_increase" },
    { id: "ntf_14", userId: "u_rst1", title: "New 5★ review", body: "Sujana Thapa: “Best momos in Patan, steamed to perfection.”", channel: ["IN_APP", "PUSH", "WHATSAPP"], read: false, at: hoursAgo(4), link: "/dashboard/restaurant?tab=reviews", type: "review" },
    { id: "ntf_15", userId: "u_rst1", title: "MOMO10 ends in 24h", body: "Coupon has 182 redemptions left. Push a reminder to repeat customers.", channel: ["IN_APP", "EMAIL"], read: true, at: minutesAgo(58), link: "/dashboard/restaurant?tab=coupons", type: "promotion_ending" },
    { id: "ntf_16", userId: "u_rst1", title: "Shift gap tomorrow", body: "Sunday 6–10 PM has 1 cook missing. Cover the shift or it may impact delivery SLA.", channel: ["IN_APP", "PUSH", "WHATSAPP"], read: false, at: hoursAgo(7), link: "/dashboard/restaurant?tab=staff-scheduling", type: "staff_issue" },
    { id: "ntf_17", userId: "u_rst1", title: "Weekly insight — momos up 18%", body: "Steam Momos are your #1 item this week. Consider a combo to lift basket size.", channel: ["IN_APP", "EMAIL"], read: false, at: daysAgo(1), link: "/dashboard/restaurant?tab=analytics", type: "insight" },
    { id: "ntf_18", userId: "u_rst3", title: "New order ORD-6312", body: "Veg Thali × 3 for pickup at 8:10 PM.", channel: ["IN_APP", "PUSH"], read: false, at: minutesAgo(12), link: "/dashboard/restaurant?tab=orders", type: "new_order" },
  ];
}

export function buildNotificationPrefs(restaurantId: string): NotificationPrefs {
  const on: NotificationPrefsRow = { IN_APP: true, PUSH: true, EMAIL: true, SMS: true, WHATSAPP: true };
  const core: NotificationPrefsRow = { IN_APP: true, PUSH: true, EMAIL: true, SMS: false, WHATSAPP: false };
  const appEmail: NotificationPrefsRow = { IN_APP: true, PUSH: false, EMAIL: true, SMS: false, WHATSAPP: false };
  const ops: NotificationPrefsRow = { IN_APP: true, PUSH: true, EMAIL: false, SMS: true, WHATSAPP: true };
  const rows: Record<string, NotificationPrefsRow> = {
    new_order: core,
    order_cancelled: core,
    payment: core,
    settlement: { IN_APP: true, PUSH: false, EMAIL: true, SMS: false, WHATSAPP: false },
    low_stock: ops,
    price_increase: { IN_APP: true, PUSH: true, EMAIL: true, SMS: false, WHATSAPP: false },
    review: { IN_APP: true, PUSH: true, EMAIL: false, SMS: false, WHATSAPP: true },
    promotion_ending: appEmail,
    staff_issue: { IN_APP: true, PUSH: true, EMAIL: true, SMS: true, WHATSAPP: true },
    insight: { IN_APP: true, PUSH: false, EMAIL: true, SMS: false, WHATSAPP: true },
  };
  const fillAll = (r: NotificationPrefsRow): NotificationPrefsRow => ({ ...r });
  rows.new_order = fillAll(rows.new_order);
  return { restaurantId, rows: Object.fromEntries(NOTIFICATION_TYPE_KEYS.map((k) => [k, fillAll(rows[k] ?? structuredClone(on))])) };
}

export function buildAuditLogs(): AuditLog[] {
  const r = mulberry32(2);
  const actors = ["Foodailo Admin", "Super Admin", "Demo Restaurant Owner", "System"];
  const actions = ["UPDATE", "CREATE", "LOGIN", "PAYOUT", "MODERATE", "CONFIG"];
  const logs: AuditLog[] = [];
  for (let i = 0; i < 16; i++) {
    logs.push({
      id: `aud_${i + 1}`,
      actorName: actors[i % actors.length],
      action: actions[i % actions.length],
      resource: ["Restaurant", "Order", "Payout", "Commission", "Coupon", "Settings"][i % 6],
      detail: `${actions[i % actions.length]} on ${["restaurant", "order", "rider", "payout"][i % 4]} record ${i + 1}`,
      ip: `192.168.${intBetween(r, 1, 254)}.${intBetween(r, 1, 254)}`,
      at: hoursAgo(i * 3 + 1),
    });
  }
  return logs;
}

export function buildPlans(): SubscriptionPlan[] {
  return [
    {
      id: "plan_free",
      name: "Free",
      tagline: "For small restaurants getting started.",
      monthlyPrice: 0,
      annualPrice: 0,
      highlight: false,
      cta: "Start Free",
      features: [
        "Digital menu",
        "Basic orders",
        "Basic dashboard",
        "QR ordering",
        "Foodailo marketplace listing",
      ],
    },
    {
      id: "plan_starter",
      name: "Starter",
      tagline: "For growing restaurants.",
      monthlyPrice: 1499,
      annualPrice: 14990,
      highlight: false,
      cta: "Start 14-day trial",
      features: [
        "Everything in Free",
        "Order management",
        "Inventory tracking",
        "Customer list",
        "Sales reports",
        "Promotions & coupons",
      ],
    },
    {
      id: "plan_pro",
      name: "Professional",
      tagline: "For established restaurants.",
      monthlyPrice: 3499,
      annualPrice: 34990,
      highlight: true,
      cta: "Start 14-day trial",
      features: [
        "Everything in Starter",
        "Food costing & margins",
        "Staff management",
        "Customer CRM",
        "Marketing tools",
        "Loyalty program",
        "Advanced analytics",
      ],
    },
    {
      id: "plan_enterprise",
      name: "Enterprise",
      tagline: "For restaurant groups & chains.",
      monthlyPrice: 0,
      annualPrice: 0,
      highlight: false,
      cta: "Talk to Sales",
      features: [
        "Multiple branches",
        "Advanced analytics",
        "API access",
        "Custom integrations",
        "Dedicated support",
        "Custom pricing",
      ],
    },
  ];
}

export function buildSubscriptions(): Subscription[] {
  return [
    { id: "sub_1", restaurantId: "rst_1", planId: "plan_pro", status: "TRIAL", startedAt: daysAgo(8), renewsAt: daysAhead(6) },
    { id: "sub_2", restaurantId: "rst_2", planId: "plan_starter", status: "ACTIVE", startedAt: daysAgo(90), renewsAt: daysAhead(275) },
    { id: "sub_3", restaurantId: "rst_3", planId: "plan_free", status: "ACTIVE", startedAt: daysAgo(40), renewsAt: daysAhead(320) },
    { id: "sub_4", restaurantId: "rst_4", planId: "plan_starter", status: "ACTIVE", startedAt: daysAgo(60), renewsAt: daysAhead(300) },
    { id: "sub_5", restaurantId: "rst_5", planId: "plan_free", status: "ACTIVE", startedAt: daysAgo(20), renewsAt: daysAhead(340) },
  ];
}

export function buildPartnerAccounts(
  restaurants: Restaurant[],
  owners: Array<{ id: string; name: string; phone: string; email: string | null; restaurantId?: string | null }>,
): RestaurantPartnerAccount[] {
  const plans = new Map(buildPlans().map((p) => [p.id, p.name]));
  const subs = new Map(buildSubscriptions().map((s) => [s.restaurantId, s.planId]));
  const accounts: RestaurantPartnerAccount[] = [];
  for (let i = 0; i < restaurants.length; i++) {
    const rest = restaurants[i];
    const owner = owners.find((o) => o.id === rest.primaryOwnerId) ?? owners.find((o) => o.restaurantId === rest.id) ?? owners[0];
    const branch = rest.branches[0];
    const planId = subs.get(rest.id) ?? "plan_free";
    accounts.push({
      id: `pa_${rest.id}`,
      accountNo: `FDL-PRT-${String(i + 1).padStart(4, "0")}`,
      restaurantId: rest.id,
      restaurantName: rest.name,
      ownerName: owner?.name ?? "Restaurant Owner",
      phone: owner?.phone ?? rest.branches[0]?.phone ?? "+977 9800000000",
      email: owner?.email ?? null,
      branchId: branch?.id ?? "",
      branchName: branch?.name ?? "Flagship",
      address: branch?.address ?? `${rest.area}, ${rest.city}`,
      partnerStatus: rest.verified ? "ACTIVE" : "ONBOARDING",
      verified: rest.verified,
      planId,
      planName: plans.get(planId) ?? "Starter",
      commissionPct: rest.commissionPct,
      joinedAt: daysAgo(150 - i * 12),
      initialLogin: {
        loginKey: "RESTAURANT_OWNER",
        identifier: owner?.phone ?? "+977 9800000000",
        password: "demo",
        note: "Sign in at /login with this phone and any password.",
      },
    });
  }
  return accounts;
}

export function buildRiderApplications(): RiderApplication[] {
  return [
    { id: "ra_1", fullName: "Binod Tamang", phone: "+977 9800000101", city: "Kathmandu", vehicleType: "Motorbike", submittedAt: daysAgo(3), status: "PENDING", step: 3, note: "Has a 2019 Dio, available weekends." },
    { id: "ra_2", fullName: "Sujata Rai", phone: "+977 9800000102", city: "Lalitpur", vehicleType: "Scooter", submittedAt: daysAgo(1), status: "UNDER_REVIEW", step: 8, note: null },
    { id: "ra_3", fullName: "Prakash Gurung", phone: "+977 9800000103", city: "Pokhara", vehicleType: "E-bicycle", submittedAt: daysAgo(5), status: "UNDER_REVIEW", step: 9, note: "Registered as P3 transport." },
    { id: "ra_4", fullName: "Sabina Karki", phone: "+977 9800000104", city: "Bhaktapur", vehicleType: "Cycle", submittedAt: daysAgo(6), status: "PENDING", step: 1, note: null },
  ];
}

export function buildApplications(): RestaurantApplication[] {
  return [
    { id: "app_1", restaurantName: "Bhaktapur Thakali Bhancha", ownerName: "Gopal Khanal", ownerPhone: "+977 9810000101", city: "Bhaktapur", submittedAt: daysAgo(2), status: "PENDING", step: 4 },
    { id: "app_2", restaurantName: "Thamel Ramen Lab", ownerName: "Yuki Nakamura", ownerPhone: "+977 9810000102", city: "Kathmandu", submittedAt: daysAgo(4), status: "UNDER_REVIEW", step: 9 },
    { id: "app_3", restaurantName: "Boudha Vegan Kitchen", ownerName: "Tenzin Lama", ownerPhone: "+977 9810000103", city: "Kathmandu", submittedAt: daysAgo(6), status: "UNDER_REVIEW", step: 10 },
    { id: "app_4", restaurantName: "Kirtipur Khaaja Ghar", ownerName: "Sarita Maharjan", ownerPhone: "+977 9810000104", city: "Kirtipur", submittedAt: daysAgo(1), status: "PENDING", step: 2 },
  ];
}

export function buildStaff(): RestaurantStaff[] {
  const r = mulberry32(88);
  const positions = ["Head Chef", "Line Cook", "Cashier", "Manager", "Server", "Kitchen Helper"];
  const shifts = ["Morning", "Evening", "Night", "Full"];
  const names = [
    "Demo Restaurant Owner", "Ramesh Basnet", "Karuna Shrestha", "Dawa Sherpa", "Niraj Joshi", "Pabitra Gurung",
    "Bimal Karki", "Sushila Maharjan", "Anil Tamang", "Rojina Shrestha", "Deepak Rai", "Januka Lama",
    "Prakash Thapa", "Muna Shakya", "Suraj Adhikari", "Alisha Gurung",
  ];
  // [restaurantId, count, first name index]
  const plan: Array<[string, number, number]> = [
    ["rst_1", 5, 0], // flagship Sankhamul
    ["rst_6", 4, 6], // Patan
    ["rst_7", 3, 10], // Jawalakhel
    ["rst_8", 3, 13], // Baneshwor
    ["rst_2", 2, 3], // Kathmandu Momo House
  ];
  const staff: RestaurantStaff[] = [];
  let seq = 0;
  for (const [restaurantId, count, startIdx] of plan) {
    for (let i = 0; i < count; i++) {
      const idx = startIdx + i;
      seq += 1;
      const isOwner = i === 0 && restaurantId === "rst_1";
      // Keep demo identities stable: Ramesh (rst_1, i=1) is the Cashier demo account.
      const isDemoCashier = restaurantId === "rst_1" && i === 1;
      const position = isOwner ? "Manager" : isDemoCashier ? "Cashier" : i === 0 ? "Manager" : positions[i % positions.length];
      const roleId = ROLE_FOR_POSITION[position] ?? "order-support";
      const roleDef = STAFF_ROLES.find((x) => x.id === roleId);
      const name = isOwner ? names[0] : names[idx] ?? `Team ${seq}`;
      const email = isDemoCashier
        ? "ramesh@foodailokitchen.demo"
        : `${(isOwner ? "owner" : name).toLowerCase().replace(/[^a-z0-9]+/g, "")}@foodailo.example`;
      const userId = isOwner ? "u_rst1" : isDemoCashier ? "u_rst1s" : `u_rtstf_${seq}`;
      staff.push({
        id: `stf_${seq}`,
        restaurantId,
        userId,
        name,
        role: isOwner ? "RESTAURANT_OWNER" : "RESTAURANT_STAFF",
        phone: isDemoCashier ? "+977 9800000103" : `+977 980${100000 + seq * 21217}`,
        position,
        shift: shifts[i % shifts.length],
        salary: intBetween(r, 18000, 65000),
        status: "ACTIVE",
        joinedAt: daysAgo(intBetween(r, 20, 400)),
        roleId,
        department: roleDef?.department ?? "Operations",
        email,
        employmentType: isOwner ? "FULL_TIME" : pick(r, ["FULL_TIME", "FULL_TIME", "PART_TIME"] as const),
        emergencyContact: `+977 98${intBetween(r, 4000000, 9999999)}`,
        dutySchedule: DUTY_FOR_SHIFT[shifts[i % shifts.length]],
        weeklyHoliday: pick(r, ["Sunday", "Monday"] as const),
        profilePhoto: undefined,
        documents: [
          { id: `stfdoc_${seq}_1`, name: "Employment contract", status: "VALID" },
          { id: `stfdoc_${seq}_2`, name: "Government ID proof", status: "VALID" },
        ],
        responsibilities: roleDef?.responsibilities ? roleDef.responsibilities.split(";").map((s) => s.trim()) : [],
      });
    }
  }
  return staff;
}

export const MODULE_ORDER = ["orders", "kitchen", "inventory", "staff", "accounting", "delivery", "payroll", "marketing"];

export const STAFF_ROLES: StaffRole[] = [
  {
    id: "owner", title: "Owner / Super Admin", department: "Management",
    description: "Complete business control — finance, staff, policies and strategy.",
    responsibilities: "Approve payroll;Set policies;Manage branches;Full access",
    perms: rolePermsAll("full"),
  },
  {
    id: "manager", title: "Manager / Operator", department: "Management",
    description: "Daily operation: staff, orders, cash and reports.",
    responsibilities: "Run daily operations;Manage staff & cash;Review reports;Handle escalations",
    perms: permsDef([
      ["orders", "full"], ["kitchen", "manage"], ["inventory", "manage"], ["staff", "manage"],
      ["accounting", "view"], ["delivery", "manage"], ["payroll", "manage"], ["marketing", "manage"],
    ]),
  },
  {
    id: "head-cook", title: "Head Cook", department: "Kitchen",
    description: "Kitchen, food quality and production.",
    responsibilities: "Oversee kitchen;Maintain food quality;Plan production;Manage recipes",
    perms: permsDef([
      ["orders", "view"], ["kitchen", "full"], ["inventory", "manage"], ["staff", "view"],
      ["accounting", "none"], ["delivery", "none"], ["payroll", "none"], ["marketing", "none"],
    ]),
  },
  {
    id: "helper-cook", title: "Helper Cook", department: "Kitchen",
    description: "Preparation, cleaning and kitchen support.",
    responsibilities: "Prep ingredients;Clean prep area;Refill stock;Support line cooks",
    perms: permsDef([
      ["orders", "assigned"], ["kitchen", "assigned"], ["inventory", "view"], ["staff", "none"],
      ["accounting", "none"], ["delivery", "none"], ["payroll", "none"], ["marketing", "none"],
    ]),
  },
  {
    id: "order-support", title: "Order / Customer Support", department: "Customer Service",
    description: "Orders, customer communication and support.",
    responsibilities: "Take & confirm orders;Call customers;Resolve issues;Hand off to kitchen",
    perms: permsDef([
      ["orders", "full"], ["kitchen", "view"], ["inventory", "none"], ["staff", "none"],
      ["accounting", "none"], ["delivery", "view"], ["payroll", "none"], ["marketing", "view"],
    ]),
  },
  {
    id: "delivery-rider", title: "Delivery Rider", department: "Delivery",
    description: "Pickup, delivery, COD and payment collection.",
    responsibilities: "Accept deliveries;Pickup & deliver;Collect COD;Log payments",
    perms: permsDef([
      ["orders", "view"], ["kitchen", "none"], ["inventory", "none"], ["staff", "none"],
      ["accounting", "none"], ["delivery", "full"], ["payroll", "none"], ["marketing", "none"],
    ]),
  },
  {
    id: "accountant", title: "Accountant", department: "Finance",
    description: "Sales, expenses, invoices, tax and accounting.",
    responsibilities: "Record sales;Manage expenses;Issue PAN/VAT invoices;Reconcile cash",
    perms: permsDef([
      ["orders", "view"], ["kitchen", "none"], ["inventory", "view"], ["staff", "none"],
      ["accounting", "full"], ["delivery", "view"], ["payroll", "view"], ["marketing", "view"],
    ]),
  },
  {
    id: "marketing", title: "Marketing Staff", department: "Marketing",
    description: "Promotions, social media and campaigns.",
    responsibilities: "Run promotions;Manage social media;Track campaign results;Grow reviews",
    perms: permsDef([
      ["orders", "view"], ["kitchen", "none"], ["inventory", "none"], ["staff", "none"],
      ["accounting", "none"], ["delivery", "none"], ["payroll", "none"], ["marketing", "full"],
    ]),
  },
  {
    id: "inventory", title: "Inventory Staff", department: "Store & Purchasing",
    description: "Stock, purchasing and wastage control.",
    responsibilities: "Track stock;Raise purchases;Record wastage;Reorder low items",
    perms: permsDef([
      ["orders", "view"], ["kitchen", "view"], ["inventory", "full"], ["staff", "none"],
      ["accounting", "none"], ["delivery", "none"], ["payroll", "none"], ["marketing", "none"],
    ]),
  },
  {
    id: "partner-staff", title: "Restaurant Partner Staff", department: "Partnership",
    description: "Partner restaurant operations and sync.",
    responsibilities: "Coordinate partners;Sync operations;Share reports;Maintain SLAs",
    perms: permsDef([
      ["orders", "view"], ["kitchen", "view"], ["inventory", "view"], ["staff", "none"],
      ["accounting", "none"], ["delivery", "view"], ["payroll", "none"], ["marketing", "view"],
    ]),
  },
];

type PermLevel = "none" | "view" | "assigned" | "manage" | "full";
type ModulePerm = { module: string; level: PermLevel };

function rolePermsAll(level: PermLevel): ModulePerm[] {
  return MODULE_ORDER.map((module) => ({ module, level }));
}

function permsDef(t: readonly (readonly [string, PermLevel])[]): ModulePerm[] {
  return t.map(([module, level]) => ({ module, level }));
}

const ROLE_FOR_POSITION: Record<string, string> = {
  Manager: "manager",
  "Head Chef": "head-cook",
  "Line Cook": "helper-cook",
  "Kitchen Helper": "helper-cook",
  Cashier: "order-support",
  Server: "order-support",
};

const DUTY_FOR_SHIFT: Record<string, string> = {
  Morning: "08:00 – 16:00",
  Evening: "16:00 – 00:00",
  Night: "20:00 – 04:00",
  Full: "Rotational",
};

const dayKey = (iso: string) => new Date(iso).toISOString().slice(0, 10);

export function buildAttendance(staff: RestaurantStaff[]): StaffAttendanceRecord[] {
  const r = mulberry32(91);
  const rs: StaffAttendanceRecord[] = [];
  for (const s of staff) {
    const holidayIdx = s.weeklyHoliday === "Sunday" ? 0 : 1; // 2026-09-26 is a Saturday
    for (let d = 0; d < 31; d++) {
      const date = dayKey(daysAgo(d));
      const dow = new Date(daysAgo(d)).getDay();
      if (dow === holidayIdx) {
        rs.push({ id: `att_${s.id}_${date}`, staffId: s.id, date, status: "HOLIDAY" });
        continue;
      }
      const roll = r();
      let status: AttendanceStatus = "PRESENT";
      let checkedIn: string | undefined = "09:02";
      let checkedOut: string | undefined = "17:58";
      let hours = 8;
      if (d === 0) {
        status = s.id === "stf_1" || s.id === "stf_2" ? "PRESENT" : s.id === "stf_3" ? "LATE" : "ABSENT";
        checkedIn = status === "LATE" ? "09:34" : "09:02";
        checkedOut = status === "ABSENT" ? undefined : status === "LATE" ? "17:45" : "17:58";
        hours = status === "ABSENT" ? 0 : status === "LATE" ? 7.5 : 8;
      } else if (roll < 0.02) {
        status = "ABSENT";
        checkedIn = undefined;
        checkedOut = undefined;
        hours = 0;
      } else if (roll < 0.12) {
        status = "LATE";
        checkedIn = "09:3" + Math.floor(r() * 6);
        hours = 7.5;
      } else if (roll < 0.16) {
        status = "LEAVE";
        checkedIn = undefined;
        checkedOut = undefined;
        hours = 0;
      }
      rs.push({ id: `att_${s.id}_${date}`, staffId: s.id, date, status, checkedIn, checkedOut, hours });
    }
  }
  return rs;
}

export function buildLeaveRequests(staff: RestaurantStaff[]): LeaveRequest[] {
  const ids = new Set(staff.map((s) => s.id));
  if (!ids.has("stf_3") || !ids.has("stf_5") || !ids.has("stf_2")) return [];
  return [
    { id: "lv_1", staffId: "stf_3", type: "SICK", startDate: dayKey(daysAgo(6)), endDate: dayKey(daysAgo(5)), days: 2, reason: "Fever and rest advised at CWS-Hospital", kind: "EMERGENCY", status: "APPROVED", appliedAt: dayKey(daysAgo(7)), decidedBy: "Manager", decidedAt: dayKey(daysAgo(6)) },
    { id: "lv_2", staffId: "stf_5", type: "ANNUAL", startDate: dayKey(daysAhead(9)), endDate: dayKey(daysAhead(11)), days: 3, reason: "Family function in Pokhara", kind: "PLANNED", status: "PENDING", appliedAt: dayKey(daysAgo(1)) },
    { id: "lv_3", staffId: "stf_2", type: "EMERGENCY", startDate: dayKey(daysAhead(2)), endDate: dayKey(daysAhead(2)), days: 1, reason: "Emergency at home", kind: "EMERGENCY", status: "PENDING", appliedAt: dayKey(hoursAgo(6)) },
  ];
}

export function buildLeaveBalances(staff: RestaurantStaff[]): Record<string, { annual: number; used: number }> {
  const r = mulberry32(92);
  const out: Record<string, { annual: number; used: number }> = {};
  for (const s of staff) {
    const annual = intBetween(r, 18, 24);
    const used = intBetween(r, 2, 8);
    out[s.id] = {
      annual,
      used: s.id === "stf_3" ? used + 2 : used,
    };
  }
  return out;
}

/** Foodailo's default scan rule. Every restaurant starts here and may diverge. */
export const DEFAULT_ATTENDANCE_POLICY: Omit<AttendancePolicy, "restaurantId"> = {
  dutyStart: "07:00",
  graceMinutes: 30,
  reviewWindowMinutes: 30,
  absentAfterMinutes: 60,
  autoMarkAbsent: true,
  blockAfterAbsent: true,
};

/** Seed one policy per restaurant so each branch owns its own rule, not a shared Foodailo default. */
export function buildAttendancePolicies(restaurants: Restaurant[]): Record<string, AttendancePolicy> {
  const out: Record<string, AttendancePolicy> = {};
  for (const r of restaurants) {
    const pol: AttendancePolicy = { ...DEFAULT_ATTENDANCE_POLICY, restaurantId: r.id };
    if (r.id === "rst_2") {
      pol.dutyStart = "09:00";
      pol.graceMinutes = 15;
      pol.reviewWindowMinutes = 30;
      pol.absentAfterMinutes = 45;
    }
    if (r.id === "rst_3") {
      pol.dutyStart = "08:30";
      pol.graceMinutes = 30;
      pol.reviewWindowMinutes = 45;
      pol.absentAfterMinutes = 75;
      pol.autoMarkAbsent = false;
    }
    out[r.id] = pol;
  }
  return out;
}

export function buildStaffActivity(staff: RestaurantStaff[]): { id: string; staffId: string; at: string; text: string }[] {
  const r = mulberry32(93);
  const out: { id: string; staffId: string; at: string; text: string }[] = [];
  let seq = 0;
  for (const s of staff) {
    seq += 1;
    out.push({ id: `act_${seq}_1`, staffId: s.id, at: s.joinedAt, text: "Joined the team" });
    seq += 1;
    out.push({ id: `act_${seq}_1`, staffId: s.id, at: daysAgo(intBetween(r, 2, 20)), text: "Profile & documents completed" });
    if (s.id === "stf_3") out.push({ id: "act_s3_leave", staffId: s.id, at: dayKey(daysAgo(6)), text: "Sick leave approved (2 days)" });
    if (s.id === "stf_5") out.push({ id: "act_s5_leave", staffId: s.id, at: dayKey(daysAgo(1)), text: "Applied annual leave (3 days) — pending" });
  }
  return out;
}

export function buildExpenses(restaurants: Restaurant[]): RestaurantExpense[] {
  const r = mulberry32(77);
  const scaleFor: Record<string, number> = { rst_1: 1, rst_6: 0.62, rst_7: 0.48, rst_8: 0.38, rst_2: 0.9, rst_3: 0.5, rst_4: 0.72, rst_5: 0.4 };
  const baseByCategory: Record<string, number> = {
    Rent: 60000,
    Electricity: 20000,
    Gas: 4500,
    Salary: 60000,
    Packaging: 9000,
    Ingredients: 34000,
    Marketing: 14000,
    Maintenance: 11000,
    Other: 5000,
  };
  const titles: Record<string, string[]> = {
    Rent: ["Shop rent", "Storefront lease"],
    Electricity: ["Electricity bill", "Water & sewerage", "Generator fuel"],
    Gas: ["LPG kitchen refill", "Kitchen gas cylinder", "Stove burner gas"],
    Salary: ["Bi-weekly payroll", "Overtime allowance", "Festival bonus"],
    Packaging: ["Packaging materials", "Bags & napkins", "Rider incentives"],
    Ingredients: ["Meat & produce order", "Spices restock", "Cooking oil reorder"],
    Marketing: ["Social ads", "Promo flyers", "Coupon campaign"],
    Maintenance: ["Stove maintenance", "Fridge servicing", "Plumbing repair"],
    Other: ["Tableware restock", "Staff uniforms", "Miscellaneous office"],
  };
  const fixed: Array<[string, number, string, number]> = [
    ["Rent", 60000, "Shop rent", 30],
    ["Electricity", 20000, "Electricity bill", 26],
    ["Salary", 60000, "Bi-weekly payroll", 24],
    ["Gas", 4500, "LPG kitchen refill", 12],
    ["Salary", 60000, "Bi-weekly payroll", 10],
  ];
  const expenses: RestaurantExpense[] = [];
  let seq = 0;
  for (const rest of restaurants) {
    if (rest.status !== "APPROVED") continue;
    const scale = scaleFor[rest.id] ?? 0.55;
    for (const [cat, base, title, daysBack] of fixed) {
      seq += 1;
      expenses.push({
        id: `exp_${seq}`,
        restaurantId: rest.id,
        category: cat,
        title,
        amount: Math.round(base * scale * (0.9 + r() * 0.2)),
        at: daysAgo(Math.max(0, daysBack + intBetween(r, -2, 2))),
        recurring: true,
      });
    }
    for (let i = 0; i < 7; i++) {
      const cat = pick(r, Object.keys(baseByCategory));
      const title = pick(r, titles[cat]);
      seq += 1;
      const day = intBetween(r, 0, 20);
      const at = new Date(Date.now() - day * 86_400_000 - intBetween(r, 0, 16) * 3_600_000).toISOString();
      expenses.push({
        id: `exp_${seq}`,
        restaurantId: rest.id,
        category: cat,
        title,
        amount: Math.round(baseByCategory[cat] * scale * (0.6 + r() * 0.9)),
        at,
        recurring: false,
      });
    }
  }
  return expenses;
}

export function buildDocuments(): RestaurantDocument[] {
  const expSoon = daysAhead(18);
  const expLater = daysAhead(320);
  const issued = daysAgo(240);
  return [
    { id: "doc_1", restaurantId: "rst_1", type: "PAN", label: "PAN card", status: "VERIFIED", number: "PAN-1042-5591", issuedAt: issued },
    { id: "doc_2", restaurantId: "rst_1", type: "LICENSE", label: "Food business license", status: "VERIFIED", number: "FBL-LAL-2217", issuedAt: issued, expiresAt: expSoon },
    { id: "doc_3", restaurantId: "rst_1", type: "BANK", label: "Bank account detail", status: "VERIFIED", number: "GLOBAL-0008-1142", issuedAt: issued },
    { id: "doc_4", restaurantId: "rst_2", type: "MUNICIPALITY", label: "Municipality registration", status: "VERIFIED", number: "MUN-4520", issuedAt: issued, expiresAt: expLater },
    { id: "doc_5", restaurantId: "rst_3", type: "PAN", label: "PAN card", status: "PENDING", number: "PAN-9981-2044", issuedAt: daysAgo(3) },
  ];
}

export function buildInventory() {
  const r = mulberry32(202);
  const suppliers: Supplier[] = [
    { id: "sup_1", name: "Kalimati Fresh Supply", category: "Vegetables", phone: "+977 9841000001" },
    { id: "sup_2", name: "Ghorahi Poultry Farms", category: "Chicken", phone: "+977 9841000002" },
    { id: "sup_3", name: "Lalitpur Grains & Spices", category: "Grains", phone: "+977 9841000003" },
    { id: "sup_4", name: "New Road Dairy", category: "Dairy", phone: "+977 9841000004" },
  ];
  const ingr: Array<[string, string, number, number]> = [
    ["Chicken (breast)", "kg", 480, 12],
    ["Basmati rice", "kg", 165, 25],
    ["Flour", "kg", 95, 20],
    ["Tomatoes", "kg", 80, 10],
    ["Onions", "kg", 60, 15],
    ["Potatoes", "kg", 45, 20],
    ["Cooking oil", "L", 220, 10],
    ["Momo half-plate", "unit", 55, 40],
    ["Milk", "L", 110, 8],
    ["Cheese", "kg", 640, 4],
    ["Fresh coriander", "bunch", 25, 30],
    ["Ginger-garlic paste", "kg", 240, 6],
  ];
  const ingredients: Ingredient[] = ingr.map(([name, unit, price, threshold], i) => ({
    id: `ing_${i + 1}`,
    name,
    unit,
    purchasePrice: price,
    stock: intBetween(r, 1, 60),
    lowStockThreshold: threshold,
    wastage: intBetween(r, 0, 6),
  }));
  const txns: InventoryTransaction[] = [];
  let seq = 0;
  for (let d = 12; d >= 0; d--) {
    const count = intBetween(r, 2, 5);
    for (let i = 0; i < count; i++) {
      seq += 1;
      const ing = ingredients[Math.floor(r() * ingredients.length)];
      const type = ["IN", "OUT", "PURCHASE", "WASTAGE"] as const;
      const t = type[Math.floor(r() * (r() > 0.8 ? 4 : 3))];
      txns.push({
        id: `invtx_${seq}`,
        ingredientId: ing.id,
        ingredientName: ing.name,
        type: t,
        qty: t === "IN" || t === "PURCHASE" ? intBetween(r, 5, 40) : intBetween(r, 1, 8),
        at: new Date(Date.now() - d * 86_400_000 - i * 3_600_000).toISOString(),
        note: t === "PURCHASE" ? "Purchase order" : t === "WASTAGE" ? "Daily waste" : `${t} entry`,
      });
    }
  }
  return { suppliers, ingredients, inventoryTransactions: txns };
}

export function buildWallets() {
  const r = mulberry32(13);
  const wallets: Wallet[] = [
    { id: "wal_cust1", ownerId: "u_cust1", ownerType: "CUSTOMER", balance: 1245, currency: "NPR" },
    { id: "wal_rdr1", ownerId: "u_rdr1", ownerType: "RIDER", balance: 3850, currency: "NPR" },
    { id: "wal_rdr2", ownerId: "u_rdr2", ownerType: "RIDER", balance: 2140, currency: "NPR" },
    { id: "wal_rdr3", ownerId: "u_rdr3", ownerType: "RIDER", balance: 1690, currency: "NPR" },
    { id: "wal_rdr4", ownerId: "u_rdr4", ownerType: "RIDER", balance: 920, currency: "NPR" },
    { id: "wal_rdr5", ownerId: "u_rdr5", ownerType: "RIDER", balance: 2530, currency: "NPR" },
    { id: "wal_rdr6", ownerId: "u_rdr6", ownerType: "RIDER", balance: 610, currency: "NPR" },
    { id: "wal_corp1", ownerId: "corp_1", ownerType: "CORPORATE", balance: 125810, currency: "NPR" },
    { id: "wal_corp2", ownerId: "corp_2", ownerType: "CORPORATE", balance: 61660, currency: "NPR" },
    { id: "wal_fa", ownerId: "u_fa1", ownerType: "FA", balance: 2_450_000, currency: "NPR" },
    { id: "wal_cust2", ownerId: "u_cust2", ownerType: "CUSTOMER", balance: 340, currency: "NPR" },
  ];
  const txns: WalletTransaction[] = [];
  let seq = 0;
  const types = ["TOPUP", "CREDIT", "DEBIT", "REFUND", "CASHBACK", "PROMO", "LOYALTY"] as const;
  const labels = ["Wallet top-up", "Order payment", "Order payment", "Refund from cancelled order", "Cashback on order", "Promotional credit", "Loyalty points credit"];
  for (const w of wallets) {
    for (let i = 0; i < 6; i++) {
      seq += 1;
      const t = types[Math.floor(r() * types.length)];
      const amount = t === "TOPUP" ? intBetween(r, 500, 3000) : intBetween(r, 20, 1200);
      txns.push({
        id: `wtx_${seq}`,
        walletId: w.id,
        type: t,
        label: labels[types.indexOf(t)],
        amount: t === "DEBIT" ? -amount : amount,
        balanceAfter: 0,
        at: new Date(Date.now() - i * 2 * 86_400_000 - Math.floor(r() * 20) * 86_400_000).toISOString(),
        reference: t === "DEBIT" ? `ORD-${1000 + seq}` : null,
      });
    }
  }
  return { wallets, walletTransactions: txns };
}

export function buildProcurement() {
  const r = mulberry32(41);
  const ingr: Array<[number, number, number]> = [
    // [ingredientId idx, qty, price multiplier on base]
    [1, 25, 1], // Chicken (breast)
    [2, 30, 1], // Basmati rice
    [7, 18, 1.12], // Cooking oil (rising)
    [10, 6, 1.16], // Cheese (rising)
    [4, 20, 1.06], // Tomatoes
    [5, 25, 1.05], // Onions
    [3, 20, 1], // Flour
    [9, 15, 1.03], // Milk
  ];
  const base: Record<number, number> = { 1: 480, 2: 165, 3: 95, 4: 80, 5: 60, 6: 45, 7: 220, 8: 55, 9: 110, 10: 640, 11: 25, 12: 240 };
  const prices: number[] = [480, 165, 95, 80, 60, 45, 220, 55, 110, 640, 25, 240];
  const names: string[] = ["Chicken (breast)", "Basmati rice", "Flour", "Tomatoes", "Onions", "Potatoes", "Cooking oil", "Momo half-plate", "Milk", "Cheese", "Fresh coriander", "Ginger-garlic paste"];
  const sups = new Map([
    [1, { id: "sup_1", name: "Kalimati Fresh Supply", category: "Vegetables" }],
    [2, { id: "sup_2", name: "Ghorahi Poultry Farms", category: "Chicken" }],
    [3, { id: "sup_3", name: "Lalitpur Grains & Spices", category: "Grains" }],
    [4, { id: "sup_4", name: "New Road Dairy", category: "Dairy" }],
  ]);

  // 6 demo POs: rst_1 gets a full mixed spread, rst_2 a lighter one.
  const plan: Array<[string, number, number, "DRAFT" | "SENT" | "RECEIVED" | "PAID", number, number[]]> = [
    ["rst_1", 1, 1, "PAID", 4, [1, 2, 7, 5]], // weekly veg + grains + oil
    ["rst_1", 2, 2, "PAID", 2, [1]], // poultry restock
    ["rst_1", 3, 3, "RECEIVED", 3, [2, 3, 11]],
    ["rst_1", 4, 4, "SENT", 2, [10, 9]],
    ["rst_1", 5, 3, "DRAFT", 4, [1, 2, 7, 4]],
    ["rst_2", 1, 2, "PAID", 3, [1, 5, 8]],
  ];
  const pos: PurchaseOrder[] = plan.map(([restaurantId, seq, supIdx, status, daysAgoN, idxs], i) => {
    const sup = sups.get(supIdx)!;
    const items: PurchaseOrderItem[] = idxs.map((ingIdx, k) => {
      const [rIdx, qty, mult] = ingr.find(([a]) => a === ingIdx) ?? [ingIdx, intBetween(r, 10, 25), 1];
      const unitPrice = Math.round(prices[rIdx - 1]! * mult);
      return {
        id: `poi_${i + 1}_${k + 1}`,
        ingredientId: `ing_${ingIdx}`,
        ingredientName: names[ingIdx - 1]!,
        unit: ingIdx === 7 || ingIdx === 9 ? "L" : "kg",
        qty,
        unitPrice,
        amount: Math.round(qty * unitPrice),
      };
    });
    const subtotal = items.reduce((a, it) => a + it.amount, 0);
    const deliveryFee = subtotal > 4000 ? 0 : 100;
    return {
      id: `po_${i + 1}`,
      number: `PO-104${seq}`,
      restaurantId,
      supplierId: sup.id,
      supplierName: sup.name,
      status,
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      orderedAt: daysAgo(daysAgoN + intBetween(r, 0, 3)),
      receivedAt: status === "RECEIVED" || status === "PAID" ? daysAgo(daysAgoN - 1) : null,
      paidAt: status === "PAID" ? daysAgo(daysAgoN - 1) : null,
      note: null,
    };
  });
  return { purchaseOrders: pos };
}

export function buildMarketing(orders: Order[]) {
  const marketingTemplates: MarketingTemplate[] = [
    { id: "tpl_winback_sms", channel: "SMS", title: "Win back lapsed diners", body: "Namaste {name}, we miss you! Order at {restaurant} today and enjoy 15% off with code {code}. Valid this week.", tags: ["winback", "SMS"] },
    { id: "tpl_reorder_sms", channel: "SMS", title: "Loyalty reorder nudge", body: "{name}, your usual at {restaurant} misses you \u{1F3B5} Reorder in an instant — code {code} for free delivery.", tags: ["reorder", "SMS"] },
    { id: "tpl_vip_push", channel: "PUSH", title: "VIP early access", body: "Dear {name}, Gold & Premium members get {restaurant} early access to our new menu. First-come, first-served \u{1F642}", tags: ["loyalty", "VIP"] },
    { id: "tpl_birthday_wa", channel: "WHATSAPP", title: "Birthday treat", body: "Happy birthday {name}! Your free dessert at {restaurant} is waiting with order code {code}.", tags: ["birthday", "WhatsApp"] },
    { id: "tpl_feedback_wa", channel: "WHATSAPP", title: "Post-order feedback", body: "How was your order, {name}? Reply 1-5 or tap to review {restaurant}. Your feedback shapes our kitchen.", tags: ["feedback"] },
  ];
  const campaigns: MarketingCampaign[] = [
    {
      id: "cmp_1", restaurantId: "rst_1", name: "Winback — lapsed diners", channel: "SMS",
      audience: { lastOrderDays: 21 }, audienceCount: 128, templateId: "tpl_winback_sms",
      message: "Namaste, we miss you! Order at Foodailo Kitchen today and enjoy 15% off with code WINBACK15.",
      couponCode: "WINBACK15", status: "SENT", sentAt: daysAgo(2), reach: 128, claimed: 19,
    },
    {
      id: "cmp_2", restaurantId: "rst_1", name: "VIP early menu access", channel: "PUSH",
      audience: { loyaltyTier: "gold" }, audienceCount: 42, templateId: "tpl_vip_push",
      message: "Gold & Premium members get Foodailo Kitchen early access to our new menu. First-come, first-served.",
      couponCode: null, status: "SCHEDULED", sentAt: daysAhead(2), reach: 0, claimed: 0,
    },
    {
      id: "cmp_3", restaurantId: "rst_2", name: "Welcome first-timers", channel: "WHATSAPP",
      audience: { minOrderCount: 0 }, audienceCount: 86, templateId: "tpl_reorder_sms",
      message: "Welcome to Kathmandu Momo House! First order free delivery with code MOMO10.",
      couponCode: "MOMO10", status: "DRAFT", sentAt: null, reach: 0, claimed: 0,
    },
  ];

  const delivered = orders.filter((o) => o.status === "DELIVERED" && o.customerName);
  const reviews: ReviewInvite[] = [];
  let seq = 0;
  for (const rid of ["rst_1", "rst_2", "rst_3"]) {
    const picks = delivered.filter((o) => o.restaurantId === rid).slice(0, 2);
    for (const o of picks) {
      seq += 1;
      const rating = seq % 2 === 1 ? null : seq % 3 === 0 ? 5 : 4;
      const status: ReviewInvite["status"] = seq % 2 === 1 ? "PENDING" : seq % 3 === 0 ? "REPLIED" : "SENT";
      reviews.push({
        id: `rvi_${seq}`,
        orderId: o.id,
        restaurantId: o.restaurantId,
        customerName: o.customerName,
        phone: o.customerPhone,
        rating,
        status,
        message: `How was your order? ${o.customerName} — rate {restaurant} on Foodailo.`,
        sentAt: status === "PENDING" ? null : hoursAgo(seq * 6 + 2),
      });
    }
  }

  return { templates: marketingTemplates, campaigns, reviewInvites: reviews };
}

export function buildSettings(live?: { restaurants: number; dailyOrders: number; deliveryPartners: number; customers: number; cities: number; partnerBusinesses: number }): import("@/lib/types").AppSettings {
  return {
    trustStats: live
      ? {
          restaurants: live.restaurants,
          dailyOrders: live.dailyOrders,
          deliveryPartners: live.deliveryPartners,
          customers: live.customers,
          cities: live.cities,
          partnerBusinesses: live.partnerBusinesses,
          configured: true,
        }
      : {
          restaurants: 0,
          dailyOrders: 0,
          deliveryPartners: 0,
          customers: 0,
          cities: 0,
          partnerBusinesses: 0,
          configured: false,
        },
    site: {
      name: "Foodailo",
      tagline: "More Than Food Delivery.",
      heroHeadline: "More Than Food Delivery.",
      heroSubheadline: "Foodailo connects customers, restaurants, cloud kitchens and delivery partners through one intelligent food ecosystem.",
      supportPhone: "+977 9800000000",
      supportEmail: "hello@foodailo.test",
      address: "Lalitpur, Nepal",
    },
    commissionDefaults: { restaurantPct: 10, riderPct: 25 },
    currency: "NPR",
  };
}

const RESTAURANT_NAMES = ["Foodailo Kitchen", "Kathmandu Momo House", "Patan Burger Hub", "Sankhamul Biryani", "Lalitpur Cafe"];

function dayOffset(base: Date, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function buildReservations(): Reservation[] {
  const r = mulberry32(311);
  const names = [
    "Anisha Gurung", "Pratik Maharjan", "Mina Rai", "Bikash KC", "Sujana Thapa",
    "Rabin Shrestha", "Dinesh Adhikari", "Nikita Joshi", "Samir Basnet", "Puja Karki",
  ];
  const occasions = ["Birthday", "Anniversary", "Business dinner", "Family get-together", "Casual", "Date night"];
  const timeSlots = ["12:30", "13:00", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30"];
  const now = new Date();
  // [dayOffset, status, weight] — negative offsets are history, 0 is today, positive is upcoming.
  const plan: { day: number; status: ReservationStatus }[] = [
    { day: 0, status: "REQUESTED" },
    { day: 0, status: "REQUESTED" },
    { day: 0, status: "CONFIRMED" },
    { day: 0, status: "CONFIRMED" },
    { day: 0, status: "SEATED" },
    { day: 0, status: "COMPLETED" },
    { day: 1, status: "REQUESTED" },
    { day: 1, status: "CONFIRMED" },
    { day: 1, status: "CONFIRMED" },
    { day: 2, status: "REQUESTED" },
    { day: 2, status: "CONFIRMED" },
    { day: 3, status: "CONFIRMED" },
    { day: 4, status: "REQUESTED" },
    { day: -1, status: "COMPLETED" },
    { day: -1, status: "COMPLETED" },
    { day: -1, status: "NO_SHOW" },
    { day: -2, status: "COMPLETED" },
    { day: -2, status: "CANCELLED" },
    { day: -3, status: "COMPLETED" },
    { day: -3, status: "DECLINED" },
    { day: -5, status: "COMPLETED" },
    { day: -6, status: "COMPLETED" },
  ];

  return plan.map((p, i) => {
    const status = p.status;
    const date = dayOffset(now, p.day);
    const createdAt = new Date(now.getTime() - (i + 1) * 3 * 60 * 60 * 1000).toISOString();
    const name = names[i % names.length];
    const guests = 2 + Math.floor(r() * 7);
    const tableNo = status === "SEATED" || status === "COMPLETED" || (status === "CONFIRMED" && p.day <= 0) ? 1 + (i % 18) : null;
    const events: Reservation["events"] = [
      { id: `rev_${i}_0`, at: createdAt, from: null, to: "REQUESTED", note: "Booking placed" },
    ];
    const chain: Record<ReservationStatus, ReservationStatus[]> = {
      REQUESTED: [],
      CONFIRMED: ["CONFIRMED"],
      SEATED: ["CONFIRMED", "SEATED"],
      COMPLETED: ["CONFIRMED", "SEATED", "COMPLETED"],
      DECLINED: ["DECLINED"],
      CANCELLED: ["CONFIRMED", "CANCELLED"],
      NO_SHOW: ["CONFIRMED", "NO_SHOW"],
    };
    let prev: ReservationStatus = "REQUESTED";
    chain[status].forEach((to, j) => {
      events.push({
        id: `rev_${i}_${j + 1}`,
        at: new Date(new Date(createdAt).getTime() + (j + 1) * 45 * 60 * 1000).toISOString(),
        from: prev,
        to,
        note: to === "CONFIRMED" ? "Table reserved" : to === "SEATED" ? "Guest arrived" : to === "COMPLETED" ? "Meal finished" : to === "DECLINED" ? "No table available" : to === "NO_SHOW" ? "Guest did not arrive" : "Cancelled by guest",
      });
      prev = to;
    });

    return {
      id: `rsv_${1000 + i}`,
      restaurantId: `rst_${(i % 5) + 1}`,
      restaurantName: RESTAURANT_NAMES[i % 5],
      customerId: i % 3 === 0 ? `u_cust${(i % 8) + 1}` : null,
      customerName: name,
      customerPhone: `+977 98000000${(10 + i).toString().padStart(2, "0")}`,
      date,
      time: timeSlots[i % timeSlots.length],
      guests,
      tableNo,
      occasion: i % 3 === 0 ? occasions[i % occasions.length] : null,
      note: i % 4 === 0 ? "Window table preferred if available." : null,
      status,
      createdAt,
      events,
    };
  });
}

export function buildSettlements(
  orders: { restaurantId: string; placedAt: string; total: number; status: string; orderType: string; deliveryFee: number; id?: string }[],
): Settlement[] {
  const r = mulberry32(701);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const week = 7 * 86_400_000;
  const settlements: Settlement[] = [];
  const cycles = 6;
  for (let ri = 0; ri < 5; ri++) {
    const restId = `rst_${ri + 1}`;
    const restOrders = orders.filter((o) => o.restaurantId === restId);
    for (let w = cycles - 1; w >= 0; w--) {
      const periodStart = now.getTime() - (w + 1) * week;
      const periodEnd = now.getTime() - w * week;
      const valid = restOrders.filter((o) => {
        const at = new Date(o.placedAt).getTime();
        return at >= periodStart && at < periodEnd && o.status !== "CANCELLED" && o.status !== "FAILED";
      });
      const gmv = Math.round(valid.reduce((a, o) => a + o.total, 0));
      const commissionPct = 10;
      const commission = Math.round((gmv * commissionPct) / 100);
      const deliveryFeeShare = Math.round(valid.filter((o) => o.orderType === "DELIVERY").reduce((a, o) => a + (o.deliveryFee ?? 0), 0) * 0.75);
      const adjustments = Math.round((gmv * intBetween(r, 0, 3)) / 1000);
      const deductions = Math.round((gmv * intBetween(r, 1, 4)) / 1000);
      const netPayout = Math.max(0, gmv - commission - adjustments - deductions + deliveryFeeShare);
      const status: Settlement["status"] = w >= 3 ? "PAID" : w >= 1 ? "PROCESSING" : "SCHEDULED";
      const due = new Date(periodEnd + 2 * 86_400_000 + 3 * 3_600_000);
      settlements.push({
        id: `set_${restId}_${w}`,
        number: `SET-${1036 + w}`,
        restaurantId: restId,
        periodStart: new Date(periodStart).toISOString(),
        periodEnd: new Date(periodEnd).toISOString(),
        dueOn: due.toISOString(),
        orderCount: valid.length,
        gmv,
        commissionPct,
        commission,
        deliveryFeeShare,
        adjustments,
        deductions,
        netPayout,
        status,
        payoutMethod: "Bank transfer",
        bankLast4: "4723",
        paidAt: status === "PAID" ? new Date(periodEnd + 1 * 86_400_000).toISOString() : null,
        orderIds: valid.map((o) => o.id).filter((x): x is string => Boolean(x)),
      });
    }
  }
  return settlements;
}