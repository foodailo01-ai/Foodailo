import type {
  Order,
  Payment,
  User,
  Restaurant,
  MenuCategory,
  MenuItem,
  MenuCombo,
  RestaurantApplication,
  RestaurantStaff,
  RestaurantDocument,
  Supplier,
  Ingredient,
  InventoryTransaction,
  Wallet,
  WalletTransaction,
  Rider,
  DeliveryZone,
  Coupon,
  Review,
  SupportTicket,
  Notification,
  AuditLog,
  SubscriptionPlan,
  Subscription,
  CorporateAccount,
  CorporateEmployee,
  CorporateInvoice,
  LoyaltyLevel,
  AppSettings,
  Reservation,
  RiderApplication,
  Settlement,
  NotificationPrefs,
} from "@/lib/types";
import { demoUsers } from "./users";
import { daysAgo } from "./random";
import { buildRestaurants, buildMenu, buildCombos } from "./restaurants";
import { generateOrders } from "./orders";
import { buildRecipes, buildPriceHistory } from "./recipes";
import {
  buildRiders,
  buildZones,
  buildCoupons,
  buildLoyalty,
  buildCorporate,
  buildReviews,
  buildTickets,
  buildNotifications,
  buildAuditLogs,
  buildPlans,
  buildSubscriptions,
  buildApplications,
  buildRiderApplications,
  buildPartnerAccounts,
  buildStaff,
  buildAttendance,
  buildAttendancePolicies,
  buildLeaveRequests,
  buildLeaveBalances,
  buildStaffActivity,
  buildDocuments,
  buildInventory,
  buildWallets,
  buildProcurement,
  buildMarketing,
  buildSettings,
  buildReservations,
  buildSettlements,
  buildNotificationPrefs,
  buildExpenses,
} from "./operations";

export interface FoodailoStore {
  demo: true;
  generatedAt: string;
  users: User[];
  usersByRole: Record<string, User[]>;
  restaurants: Restaurant[];
  restaurantGroups: import("@/lib/types").RestaurantGroup[];
  categories: MenuCategory[];
  menu: MenuItem[];
  combos: MenuCombo[];
  orders: Order[];
  payments: Payment[];
  riders: Rider[];
  deliveryZones: DeliveryZone[];
  coupons: Coupon[];
  loyaltyLevels: LoyaltyLevel[];
  loyaltyAccounts: import("@/lib/types").LoyaltyAccount[];
  loyaltyTransactions: import("@/lib/types").LoyaltyTransaction[];
  corporateAccounts: CorporateAccount[];
  corporateEmployees: CorporateEmployee[];
  corporateInvoices: CorporateInvoice[];
  reviews: Review[];
  tickets: SupportTicket[];
  notifications: Notification[];
  notificationPrefs: NotificationPrefs[];
  auditLogs: AuditLog[];
  recipes: import("@/lib/types").Recipe[];
  priceHistory: import("@/lib/types").IngredientPriceSeries[];
  purchaseOrders: import("@/lib/types").PurchaseOrder[];
  expenses: import("@/lib/types").RestaurantExpense[];
  expenseCustomCategories: Record<string, string[]>;
  foodCostTargets: Record<string, number>;
  loyaltyBonuses: Record<string, { id: string; customerName: string; points: number; note: string; at: string }[]>;
  diningTables: Record<string, string[]>;
  menuImages: Record<string, { mime: string; base64: string }>;
  staffImages: Record<string, { mime: string; base64: string }>;
  staffDocFiles: Record<string, { mime: string; name: string; base64: string }>;
  staffAttendance: import("@/lib/types").StaffAttendanceRecord[];
  attendancePolicies: Record<string, import("@/lib/types").AttendancePolicy>;
  staffInvites: import("@/lib/types").StaffInvite[];
  staffPins: Record<string, string>;
  leaveRequests: import("@/lib/types").LeaveRequest[];
  leaveBalances: Record<string, { annual: number; used: number }>;
  staffActivity: { id: string; staffId: string; at: string; text: string }[];
  growthState: Record<string, import("@/lib/types").GrowthState>;
  marketingTemplates: import("@/lib/types").MarketingTemplate[];
  marketingCampaigns: import("@/lib/types").MarketingCampaign[];
  reviewInvites: import("@/lib/types").ReviewInvite[];
  plans: SubscriptionPlan[];
  subscriptions: Subscription[];
  partnerAccounts: import("@/lib/types").RestaurantPartnerAccount[];
  apps: RestaurantApplication[];
  riderApps: RiderApplication[];
  staff: RestaurantStaff[];
  documents: RestaurantDocument[];
  suppliers: Supplier[];
  ingredients: Ingredient[];
  inventoryTransactions: InventoryTransaction[];
  purchaseEntries: import("@/lib/types").PurchaseEntry[];
  wallets: Wallet[];
  walletTransactions: WalletTransaction[];
  reservations: Reservation[];
  settlements: Settlement[];
  settings: AppSettings;
  cities: string[];
  foodCategories: { name: string; emoji: string; hue: string }[];
}

// Build once per process. A production build wires these tables to PostgreSQL via Prisma.
let store: FoodailoStore | null = null;

export function getStore(): FoodailoStore {
  if (store) return store;

  const users = demoUsers();
  const restaurants = buildRestaurants();
  const { categories, menu } = buildMenu(restaurants);
  const staffSeed = buildStaff();

  const menuByRestaurant = new Map<string, MenuItem[]>();
  for (const rest of restaurants) {
    menuByRestaurant.set(rest.id, menu.filter((m) => m.restaurantId === rest.id));
  }

  const { orders, payments } = generateOrders({
    restaurants: restaurants.map((r) => ({ id: r.id, name: r.name, deliveryFee: r.deliveryFee })),
    menuByRestaurant,
    zones: buildZones(),
    activeNow: 6,
  });

  const corporate = buildCorporate();
  const loyalty = buildLoyalty();
  const inventory = buildInventory();
  const wallets = buildWallets();
  const recipes = buildRecipes(menu, inventory.ingredients);
  const priceHistory = buildPriceHistory(inventory.ingredients);
  for (const series of priceHistory) {
    const last = series.points[series.points.length - 1];
    if (last) {
      const ing = inventory.ingredients.find((i) => i.id === series.ingredientId);
      if (ing) ing.purchasePrice = last.price;
    }
  }
  const marketing = buildMarketing(orders);
  const riders = buildRiders();
  const CITIES = ["Kathmandu", "Lalitpur", "Bhaktapur", "Pokhara", "Biratnagar", "Butwal", "Chitwan", "Dharan"];
  const todayStart = new Date().setHours(0, 0, 0, 0);

  store = {
    demo: true,
    generatedAt: new Date().toISOString(),
    users: [
      ...users.customers,
      ...users.restaurantOwners,
      ...users.restaurantTeam,
      ...users.riders,
      ...users.corporateAdmin,
      ...users.corporateEmployees,
      users.foodailoAdmin,
      users.superAdmin,
    ],
    usersByRole: {
      CUSTOMER: users.customers,
      RESTAURANT_OWNER: users.restaurantOwners,
      RESTAURANT_MANAGER: users.restaurantTeam.filter((u) => u.role === "RESTAURANT_MANAGER"),
      RESTAURANT_STAFF: users.restaurantTeam.filter((u) => u.role === "RESTAURANT_STAFF"),
      RIDER: users.riders,
      CORPORATE_ADMIN: users.corporateAdmin,
      CORPORATE_EMPLOYEE: users.corporateEmployees,
      FOODAILO_ADMIN: [users.foodailoAdmin],
      SUPER_ADMIN: [users.superAdmin],
    },
    restaurants,
    restaurantGroups: [
      { id: "grp_1", name: "Kathmandu Eats Group", ownerId: "u_rst2", restaurantIds: ["rst_2", "rst_3"], createdAt: daysAgo(410) },
      { id: "grp_foodailo", name: "Foodailo Restaurant Group", ownerId: "u_rst1", restaurantIds: ["rst_1", "rst_6", "rst_7", "rst_8"], createdAt: daysAgo(260) },
    ],
    categories,
    menu,
    combos: buildCombos(restaurants, menu),
    orders,
    payments,
    riders,
    deliveryZones: buildZones(),
    coupons: buildCoupons(),
    loyaltyLevels: loyalty.levels,
    loyaltyAccounts: loyalty.accounts,
    loyaltyTransactions: loyalty.txns,
    corporateAccounts: corporate.accounts,
    corporateEmployees: corporate.employees,
    corporateInvoices: corporate.invoices,
    reviews: buildReviews(),
    tickets: buildTickets(),
    notifications: buildNotifications(),
    notificationPrefs: restaurants.map((r) => buildNotificationPrefs(r.id)),
    auditLogs: buildAuditLogs(),
    recipes,
    priceHistory,
    purchaseOrders: buildProcurement().purchaseOrders,
    expenses: buildExpenses(restaurants),
    expenseCustomCategories: {},
    foodCostTargets: {},
    loyaltyBonuses: {},
    diningTables: {},
    menuImages: {},
    staffImages: {},
    staffDocFiles: {},
    staffAttendance: buildAttendance(staffSeed),
    attendancePolicies: buildAttendancePolicies(restaurants),
    staffInvites: [],
    staffPins: {},
    leaveRequests: buildLeaveRequests(staffSeed),
    leaveBalances: buildLeaveBalances(staffSeed),
    staffActivity: buildStaffActivity(staffSeed),
    growthState: {},
    marketingTemplates: marketing.templates,
    marketingCampaigns: marketing.campaigns,
    reviewInvites: marketing.reviewInvites,
    plans: buildPlans(),
    subscriptions: buildSubscriptions(),
    partnerAccounts: buildPartnerAccounts(restaurants, users.restaurantOwners),
    apps: buildApplications(),
    riderApps: buildRiderApplications(),
    staff: [
      ...staffSeed,
      {
        id: "stf_hc1",
        restaurantId: "rst_1",
        userId: "u_rst1hc",
        name: "Krishna Maharjan",
        role: "RESTAURANT_STAFF" as const,
        phone: "+977 9800000107",
        position: "Head Chef",
        shift: "Full",
        salary: 58000,
        status: "ACTIVE" as const,
        joinedAt: daysAgo(310),
        roleId: "head-cook",
        department: "Kitchen",
        email: "krishna@foodailokitchen.demo",
        employmentType: "FULL_TIME" as const,
        emergencyContact: "+977 9844000111",
        dutySchedule: "09:00 - 21:00",
        weeklyHoliday: "Sunday",
        profilePhoto: undefined,
        documents: [
          { id: "stfdoc_hc1_1", name: "Employment contract", status: "VALID" as const },
          { id: "stfdoc_hc1_2", name: "Government ID proof", status: "VALID" as const },
        ],
        responsibilities: ["Oversee kitchen", "Maintain food quality", "Plan production", "Manage recipes"],
        permissions: [
          { module: "accounting", level: "view" },
          { module: "marketing", level: "view" },
          { module: "delivery", level: "view" },
          { module: "payroll", level: "view" },
        ],
      } as RestaurantStaff,
    ],
    documents: buildDocuments(),
    suppliers: inventory.suppliers,
    ingredients: inventory.ingredients,
    inventoryTransactions: inventory.inventoryTransactions,
    purchaseEntries: [] as import("@/lib/types").PurchaseEntry[],
    wallets: wallets.wallets,
    walletTransactions: wallets.walletTransactions,
    reservations: buildReservations(),
    settlements: buildSettlements(
      orders.map((o) => ({
        restaurantId: o.restaurantId,
        placedAt: o.placedAt,
        total: o.total,
        status: o.status,
        orderType: o.orderType,
        deliveryFee: o.deliveryFee,
      })),
    ),
    settings: buildSettings({
      restaurants: restaurants.filter((r) => r.status === "APPROVED").length,
      dailyOrders: orders.filter((o) => new Date(o.placedAt).getTime() >= todayStart).length,
      deliveryPartners: riders.filter((r) => r.accepted && r.status !== "SUSPENDED").length,
      customers: new Set(orders.map((o) => o.customerId ?? o.customerName)).size,
      cities: CITIES.length,
      partnerBusinesses: corporate.accounts.length,
    }),
    cities: CITIES,
    foodCategories: [
      { name: "Nepali", emoji: "🏔️", hue: "#E8590C" },
      { name: "Momo", emoji: "🥟", hue: "#C73E1D" },
      { name: "Chinese", emoji: "🥡", hue: "#B8860B" },
      { name: "Burger & Fast Food", emoji: "🍔", hue: "#A61E4D" },
      { name: "Biryani & Indian", emoji: "🍛", hue: "#8B5CF6" },
      { name: "Cafe & Bakery", emoji: "☕", hue: "#147D64" },
      { name: "Healthy", emoji: "🥗", hue: "#1E6F5C" },
      { name: "Drinks & Dessert", emoji: "🧋", hue: "#0B7285" },
    ],
  };

  return store;
}

export { mulberry32, intBetween, daysAgo, hoursAgo, minutesAgo, uid } from "./random";