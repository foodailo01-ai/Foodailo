import { mulberry32 } from "./random";
import type {
  User,
  Restaurant,
  MenuCategory,
  MenuItem,
  Rider,
  DeliveryZone,
  Coupon,
  LoyaltyLevel,
  CorporateAccount,
  CorporateEmployee,
  CorporateInvoice,
  Review,
  SupportTicket,
  Notification,
  AuditLog,
  SubscriptionPlan,
  Subscription,
  AppSettings,
  RestaurantApplication,
  RestaurantStaff,
  RestaurantDocument,
  Supplier,
  Ingredient,
  InventoryTransaction,
  Wallet,
  WalletTransaction,
  Payment,
} from "@/lib/types";

export interface SeedUsers {
  customers: User[];
  restaurantOwner: User;
  restaurantOwners: User[];
  restaurantTeam: User[];
  riders: User[];
  corporateAdmin: User[];
  corporateEmployees: User[];
  foodailoAdmin: User;
  superAdmin: User;
}

export interface Seed {
  generatedAt: string;
  demo: true;
  users: User[];
  usersByRole: Record<string, User[]>;
  restaurants: Restaurant[];
  categories: MenuCategory[];
  menu: MenuItem[];
  riders: Rider[];
  riderUsers: User[];
  deliveryZones: DeliveryZone[];
  coupons: Coupon[];
  loyaltyLevels: LoyaltyLevel[];
  corporateAccounts: CorporateAccount[];
  corporateEmployees: CorporateEmployee[];
  corporateInvoices: CorporateInvoice[];
  reviews: Review[];
  tickets: SupportTicket[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  plans: SubscriptionPlan[];
  subscriptions: Subscription[];
  apps: RestaurantApplication[];
  staff: RestaurantStaff[];
  documents: RestaurantDocument[];
  suppliers: Supplier[];
  ingredients: Ingredient[];
  inventoryTransactions: InventoryTransaction[];
  wallets: Wallet[];
  walletTransactions: WalletTransaction[];
  payments: Payment[];
  settings: AppSettings;
  cities: string[];
  foodCategories: string[];
}

export function demoUsers(): SeedUsers {
  const mk = (p: Partial<User> & { id: string; name: string; phone: string; role: User["role"] }): User => ({
    email: null,
    avatarColor: "#FF6B00",
    active: true,
    createdAt: new Date(Date.now() - 120 * 86_400_000).toISOString(),
    ...p,
  });

  const customers = [
    mk({ id: "u_cust1", name: "Demo Customer", phone: "+977 9800000001", role: "CUSTOMER", avatarColor: "#16A34A", email: "demo.customer@foodailo.test" }),
    mk({ id: "u_cust2", name: "Sujana Thapa", phone: "+977 9800000002", role: "CUSTOMER", avatarColor: "#F59E0B" }),
    mk({ id: "u_cust3", name: "Rabin Shrestha", phone: "+977 9800000003", role: "CUSTOMER", avatarColor: "#8B5CF6" }),
    mk({ id: "u_cust4", name: "Anisha Gurung", phone: "+977 9800000004", role: "CUSTOMER", avatarColor: "#EC4899" }),
    mk({ id: "u_cust5", name: "Bikash KC", phone: "+977 9800000005", role: "CUSTOMER", avatarColor: "#06B6D4" }),
    mk({ id: "u_cust6", name: "Pratik Maharjan", phone: "+977 9800000006", role: "CUSTOMER", avatarColor: "#10B981" }),
    mk({ id: "u_cust7", name: "Mina Rai", phone: "+977 9800000007", role: "CUSTOMER", avatarColor: "#F97316" }),
    mk({ id: "u_cust8", name: "Dinesh Adhikari", phone: "+977 9800000008", role: "CUSTOMER", avatarColor: "#6366F1" }),
  ];

  const r2 = mulberry32(7);

  return {
    customers,
    restaurantOwner: mk({ id: "u_rst1", name: "Demo Restaurant Owner", phone: "+977 9800000101", role: "RESTAURANT_OWNER", avatarColor: "#FF6B00", email: "demo.owner@foodailo.test" }),
    restaurantOwners: [
      mk({ id: "u_rst1", name: "Demo Restaurant Owner", phone: "+977 9800000101", role: "RESTAURANT_OWNER", avatarColor: "#FF6B00", email: "demo.owner@foodailo.test" }),
      mk({
        id: "u_rst2",
        name: "Bina Shrestha",
        phone: "+977 9800000104",
        role: "RESTAURANT_OWNER",
        avatarColor: "#C73E1D",
        email: "bina@mohouse.demo",
        groupId: "grp_1",
        title: "Group Owner — Kathmandu Eats",
      }),
      mk({
        id: "u_rst3",
        name: "Prakash Manandhar",
        phone: "+977 9800000105",
        role: "RESTAURANT_OWNER",
        avatarColor: "#147D64",
        email: "prakash@lalitpurcafe.demo",
        restaurantId: "rst_5",
        title: "Owner — Lalitpur Cafe",
      }),
    ],
    restaurantTeam: [
      mk({
        id: "u_rst1m",
        name: "Sita Adhikari",
        phone: "+977 9800000102",
        role: "RESTAURANT_MANAGER",
        email: "sita@foodailokitchen.demo",
        restaurantId: "rst_1",
        title: "Operations Manager",
        avatarColor: "#8B5CF6",
      }),
      mk({
        id: "u_rst1s",
        name: "Ramesh Basnet",
        phone: "+977 9800000103",
        role: "RESTAURANT_STAFF",
        email: "ramesh@foodailokitchen.demo",
        restaurantId: "rst_1",
        branchId: "br_1",
        title: "Cashier — Flagship",
        avatarColor: "#06B6D4",
      }),
      mk({
        id: "u_rst1hc",
        name: "Krishna Maharjan",
        phone: "+977 9800000107",
        role: "RESTAURANT_STAFF",
        email: "krishna@foodailokitchen.demo",
        restaurantId: "rst_1",
        branchId: "br_1",
        title: "Head Cook — Flagship",
        avatarColor: "#F59E0B",
      }),
      mk({
        id: "u_rst2k",
        name: "Kiran Gurung",
        phone: "+977 9800000106",
        role: "RESTAURANT_MANAGER",
        email: "kiran@khmer.demo",
        restaurantId: "rst_2",
        title: "Branch Manager — Baneshwor",
        avatarColor: "#F59E0B",
      }),
      mk({
        id: "u_rst3m",
        name: "Dawa Sherpa",
        phone: "+977 9800000107",
        role: "RESTAURANT_MANAGER",
        email: "dawa@patanburgerhub.demo",
        restaurantId: "rst_3",
        title: "Kitchen Ops — Cloud Kitchen",
        avatarColor: "#EC4899",
      }),
    ],
    riders: [
      mk({ id: "u_rdr1", name: "Demo Rider", phone: "+977 9800000201", role: "RIDER", avatarColor: "#16A34A", email: "demo.rider@foodailo.test" }),
      mk({ id: "u_rdr2", name: "Suresh Tamang", phone: "+977 9800000202", role: "RIDER", avatarColor: "#F59E0B" }),
      mk({ id: "u_rdr3", name: "Kiran Bhandari", phone: "+977 9800000203", role: "RIDER", avatarColor: "#8B5CF6" }),
      mk({ id: "u_rdr4", name: "Prakash Malla", phone: "+977 9800000204", role: "RIDER", avatarColor: "#06B6D4" }),
      mk({ id: "u_rdr5", name: "Sunita Limbu", phone: "+977 9800000205", role: "RIDER", avatarColor: "#EC4899" }),
      mk({ id: "u_rdr6", name: "Govinda Shrestha", phone: "+977 9800000206", role: "RIDER", avatarColor: "#10B981" }),
    ],
    corporateAdmin: [
      mk({ id: "u_crp1", name: "Demo Corporate Admin", phone: "+977 9800000301", role: "CORPORATE_ADMIN", avatarColor: "#6366F1", email: "demo.corporate@foodailo.test", corporateId: "corp_1" }),
      mk({ id: "u_crp2", name: "Nepal Digital Pvt Ltd", phone: "+977 9800000302", role: "CORPORATE_ADMIN", avatarColor: "#F59E0B", corporateId: "corp_2" }),
    ],
    corporateEmployees: [
      mk({ id: "u_ce1", name: "Aakash Rana", phone: "+977 9800000311", role: "CORPORATE_EMPLOYEE", avatarColor: "#8B5CF6", email: "aakash@ndpl.test", corporateId: "corp_1" }),
      mk({ id: "u_ce2", name: "Priya Shrestha", phone: "+977 9800000312", role: "CORPORATE_EMPLOYEE", avatarColor: "#EC4899", email: "priya@ndpl.test", corporateId: "corp_1" }),
    ],
    foodailoAdmin: mk({ id: "u_fa1", name: "Foodailo Admin", phone: "+977 9800000401", role: "FOODAILO_ADMIN", avatarColor: "#DC2626", email: "admin@foodailo.test" }),
    superAdmin: mk({ id: "u_sa1", name: "Super Admin", phone: "+977 9800000501", role: "SUPER_ADMIN", avatarColor: "#111827", email: "root@foodailo.test" }),
  };
}