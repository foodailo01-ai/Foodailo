export type RestaurantStatus =
  | "PENDING"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export interface RestaurantBranch {
  id: string;
  restaurantId: string;
  name: string;
  address: string;
  city: string;
  area: string;
  phone: string;
  isActive: boolean;
}

export interface OpeningHour {
  day: string;
  open: string; // "HH:MM"
  close: string; // "HH:MM"
  closed: boolean;
}

export const PRICE_LEVEL_LABEL: Record<1 | 2 | 3, string> = {
  1: "Budget · under Rs 500",
  2: "Moderate · Rs 500–1,500",
  3: "Premium · over Rs 1,500",
};

export type RestaurantKind =
  | "SINGLE"
  | "MULTI_BRANCH"
  | "CLOUD_KITCHEN"
  | "CAFE"
  | "FAST_FOOD"
  | "FINE_DINING";

export type RestaurantTier = "STARTUP" | "GROWTH" | "SCALE";

export interface RestaurantCapabilities {
  dineIn: boolean;
  takeaway: boolean;
  delivery: boolean;
  reservations: boolean;
  qrOrdering: boolean;
}

export interface RestaurantGroup {
  id: string;
  name: string;
  ownerId: string;
  restaurantIds: string[];
  createdAt: string;
}

export const RESTAURANT_KIND_LABEL: Record<RestaurantKind, string> = {
  SINGLE: "Single Restaurant",
  MULTI_BRANCH: "Multi-branch",
  CLOUD_KITCHEN: "Cloud Kitchen",
  CAFE: "Cafe",
  FAST_FOOD: "Fast Food",
  FINE_DINING: "Fine Dining",
};

export const RESTAURANT_TIER_LABEL: Record<RestaurantTier, string> = {
  STARTUP: "Startup",
  GROWTH: "Growth",
  SCALE: "Scale",
};

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  cuisine: string;
  city: string;
  area: string;
  status: RestaurantStatus;
  verified: boolean;
  rating: number;
  reviewCount: number;
  deliveryTimeMin: number;
  deliveryFee: number;
  minOrder: number;
  commissionPct: number;
  imageHue: string;
  primaryOwnerId: string;
  kind: RestaurantKind;
  tier: RestaurantTier;
  cap: RestaurantCapabilities;
  groupId: string | null;
  branches: RestaurantBranch[];
  priceLevel?: 1 | 2 | 3;
  coverHue?: string;
  openingHours?: OpeningHour[];
}

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Electricity",
  "Gas",
  "Salary",
  "Packaging",
  "Ingredients",
  "Marketing",
  "Maintenance",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface RestaurantExpense {
  id: string;
  restaurantId: string;
  category: string;
  title: string;
  amount: number;
  at: string;
  recurring: boolean;
}

export const GROWTH_SECTIONS = [
  { id: "sales", label: "Sales Growth", emoji: "📈", desc: "Revenue, order value, peak hours" },
  { id: "customers", label: "Customer Growth", emoji: "🤝", desc: "Repeat rate, win-back, VIPs" },
  { id: "menu", label: "Menu Optimization", emoji: "🍽️", desc: "Stars, combos, slow movers" },
  { id: "foodcost", label: "Food Cost", emoji: "💸", desc: "Margin, ingredient alerts, wastage" },
  { id: "marketing", label: "Marketing", emoji: "📣", desc: "Campaigns, coupons, invites" },
  { id: "reviews", label: "Reviews", emoji: "⭐", desc: "Rating, response, review invites" },
  { id: "operations", label: "Operations", emoji: "⚙️", desc: "Delivery, cancellations, stock" },
] as const;

export type GrowthSectionId = (typeof GROWTH_SECTIONS)[number]["id"];

export interface GrowthOpportunity {
  id: string;
  section: GrowthSectionId;
  priority: "high" | "medium" | "low";
  impact: number;
  confidence: number;
  title: string;
  summary: string;
  traits: string[];
  evidence: string[];
  experiment: { title: string; detail: string };
  campaign?: {
    name: string;
    channel: CampaignChannel;
    message: string;
    couponCode?: string | null;
    audience: CampaignAudienceFilter;
  };
}

export interface GrowthState {
  saved: string[];
  dismissed: string[];
  campaigns: string[];
}

export const INSIGHT_CATEGORIES = [
  { id: "sales", label: "Sales", emoji: "📈" },
  { id: "menu", label: "Menu & Dishes", emoji: "🍽️" },
  { id: "cost", label: "Cost & Margin", emoji: "💸" },
  { id: "customers", label: "Customers", emoji: "🤝" },
  { id: "marketing", label: "Marketing", emoji: "📣" },
  { id: "reviews", label: "Reviews", emoji: "⭐" },
  { id: "operations", label: "Operations", emoji: "⚙️" },
] as const;

export type InsightCategoryId = (typeof INSIGHT_CATEGORIES)[number]["id"];

export type InsightTone = "good" | "neutral" | "risk";

export interface BusinessInsight {
  id: string;
  category: InsightCategoryId;
  tone: InsightTone;
  title: string;
  summary: string;
  action: string;
  evidence: string[];
  delta?: string;
}

export interface RestaurantStaff {
  id: string;
  restaurantId: string;
  userId: string;
  name: string;
  role: string;
  phone: string;
  position: string;
  shift: string;
  salary: number;
  status: "ACTIVE" | "INACTIVE" | "INVITED";
  joinedAt: string;
  roleId?: string;
  department?: string;
  email?: string;
  employmentType?: "FULL_TIME" | "PART_TIME" | "CONTRACT";
  emergencyContact?: string;
  dutySchedule?: string;
  weeklyHoliday?: string;
  profilePhoto?: string;
  documents?: { id: string; name: string; status: "VALID" | "EXPIRING" | "PENDING" | "MISSING"; fileKey?: string }[];
  responsibilities?: string[];
  permissions?: { module: string; level: "none" | "view" | "assigned" | "manage" | "full" }[];
}

export type StaffInviteChannel = "SMS" | "EMAIL" | "WHATSAPP";

/** One-time invitation for a staff member to activate their account (SMS/Email/WhatsApp). */
export interface StaffInvite {
  id: string;
  staffId: string;
  restaurantId: string;
  token: string;
  channels: StaffInviteChannel[];
  status: "PENDING" | "ACCEPTED" | "EXPIRED";
  sentAt: string;
  acceptedAt?: string;
  acceptedBy?: string;
  expiresAt: string;
}

export interface StaffRole {
  id: string;
  title: string;
  department: string;
  responsibilities: string;
  description: string;
  perms: { module: string; level: "none" | "view" | "assigned" | "manage" | "full" }[];
}

export type AttendanceStatus = "PRESENT" | "LATE" | "LATE_REVIEW" | "ABSENT" | "LEAVE" | "HALF_DAY" | "HOLIDAY" | "OVERTIME";

/** Per-restaurant attendance policy. Each branch configures its own scan rules. */
export interface AttendancePolicy {
  restaurantId: string;
  /** Duty start time, 24h "HH:MM". */
  dutyStart: string;
  /** Minutes after duty start that still counts as Late (0–30 min late → Late). */
  graceMinutes: number;
  /** Extra minutes after the grace window → Late / Manager Review (30–60 min late). */
  reviewWindowMinutes: number;
  /** Absolute cap of minutes late; beyond this the shift is Leave/Absent per policy. */
  absentAfterMinutes: number;
  /** When enabled, staff with no check-in after the late window closes are auto-marked Absent / Missing Attendance. */
  autoMarkAbsent: boolean;
  /** When true, a QR clock-in later than absentAfterMinutes is recorded but does not start a paid shift. */
  blockAfterAbsent: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface StaffAttendanceRecord {
  id: string;
  staffId: string;
  date: string;
  status: AttendanceStatus;
  checkedIn?: string;
  checkedOut?: string;
  hours?: number;
  note?: string;
  approvedBy?: string;
  /** ISO timestamps from QR punch scans (clock in / clock out). */
  clockedInAt?: string;
  clockedOutAt?: string;
  source?: "QR" | "MANUAL";
  /** True when the arrival fell in the Late / Manager Review band. */
  needsReview?: boolean;
  /** Whole minutes late versus the restaurant's policy duty start (0 when on time). */
  lateMinutes?: number;
}

export type LeaveType = "ANNUAL" | "SICK" | "EMERGENCY" | "PLANNED" | "UNPAID";

export interface LeaveRequest {
  id: string;
  staffId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  kind: "PLANNED" | "EMERGENCY";
  status: "PENDING" | "APPROVED" | "REJECTED";
  appliedAt: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface RestaurantApplication {
  id: string;
  restaurantName: string;
  ownerName: string;
  ownerPhone: string;
  city: string;
  submittedAt: string;
  status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
  step: number;
  note?: string | null;
  /** Set when Foodailo approves the application and opens the partner account. */
  partnerRestaurantId?: string;
}

export type PartnerStatus = "ONBOARDING" | "ACTIVE" | "SUSPENDED";

/** Opened by Foodailo the moment a restaurant is approved to join the platform. */
export interface RestaurantPartnerAccount {
  id: string;
  accountNo: string;
  restaurantId: string;
  restaurantName: string;
  ownerName: string;
  phone: string;
  email: string | null;
  branchId: string;
  branchName: string;
  address: string;
  partnerStatus: PartnerStatus;
  verified: boolean;
  planId: string;
  planName: string;
  commissionPct: number;
  joinedAt: string;
  initialLogin: { loginKey: string; identifier: string; password: string; note: string };
}

export interface RestaurantDocument {
  id: string;
  restaurantId: string;
  type: string;
  label: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  number?: string;
  issuedAt?: string;
  expiresAt?: string;
}

export interface MenuVariant {
  id: string;
  label: string;
  priceDelta: number;
}

export interface MenuAddon {
  id: string;
  label: string;
  price: number;
}

export interface MenuCombo {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  emoji: string;
  itemIds: string[];
  discountPct: number;
  available: boolean;
  createdAt: string;
}

export interface MenuCategory {
  id: string;
  restaurantId: string;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  categoryId: string;
  name: string;
  description: string;
  basePrice: number;
  mrp: number;
  imageHue: string;
  emoji: string;
  image?: string;
  tags: string[];
  available: boolean;
  isVeg: boolean;
  prepMinutes: number;
  soldCount: number;
  popularity: number;
  cost: number;
  variations: MenuVariant[];
  addons: MenuAddon[];
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  purchasePrice: number;
  stock: number;
  lowStockThreshold: number;
  wastage: number;
}

export interface InventoryTransaction {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: "IN" | "OUT" | "WASTAGE" | "PURCHASE" | "ADJUSTMENT";
  qty: number;
  at: string;
  note: string;
  restaurantId?: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  category: string;
  phone: string;
}

export interface PurchaseEntry {
  id: string;
  entryNo: string;
  restaurantId: string;
  at: string;
  supplierId: string;
  supplierName: string;
  invoiceNo: string;
  ingredientId: string;
  ingredientName: string;
  category: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
  batchNo: string;
  expiryDate: string | null;
  storageLocation: string;
  enteredBy: string;
  approvedBy: string;
}

export type PurchaseOrderStatus = "DRAFT" | "SENT" | "RECEIVED" | "PAID" | "CANCELLED";

export interface PurchaseOrderItem {
  id: string;
  ingredientId: string;
  ingredientName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

export interface PurchaseOrder {
  id: string;
  number: string;
  restaurantId: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  orderedAt: string;
  receivedAt: string | null;
  paidAt: string | null;
  note: string | null;
}

export type CampaignChannel = "SMS" | "WHATSAPP" | "PUSH" | "EMAIL";

export interface CampaignAudienceFilter {
  lastOrderDays?: number | null;
  minOrderCount?: number | null;
  minSpend?: number | null;
  loyaltyTier?: string | null;
  dineInOnly?: boolean;
  hasReview?: boolean | null;
}

export interface MarketingCampaign {
  id: string;
  restaurantId: string;
  name: string;
  channel: CampaignChannel;
  audience: CampaignAudienceFilter;
  audienceCount: number;
  templateId: string | null;
  message: string;
  couponCode: string | null;
  status: "DRAFT" | "SCHEDULED" | "SENT";
  sentAt: string | null;
  reach: number;
  claimed: number;
}

export interface MarketingTemplate {
  id: string;
  channel: CampaignChannel;
  title: string;
  body: string;
  tags: string[];
}

export interface ReviewInvite {
  id: string;
  orderId: string;
  restaurantId: string;
  customerName: string;
  phone: string;
  rating: number | null;
  status: "PENDING" | "SENT" | "REPLIED";
  message: string;
  sentAt: string | null;
}

export interface RecipeIngredient {
  id: string;
  ingredientId: string;
  name: string;
  unit: string;
  qty: number;
}

export interface Recipe {
  itemId: string;
  packagingCost: number;
  ingredients: RecipeIngredient[];
}

export interface IngredientPricePoint {
  at: string;
  price: number;
}

export interface IngredientPriceSeries {
  ingredientId: string;
  points: IngredientPricePoint[];
}