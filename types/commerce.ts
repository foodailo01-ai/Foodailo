export interface Coupon {
  id: string;
  code: string;
  title: string;
  type: "PERCENT" | "FIXED" | "FREE_DELIVERY" | "FIRST_ORDER";
  value: number;
  maxDiscount: number | null;
  minOrder: number;
  usageLimit: number;
  usedCount: number;
  startAt: string;
  endAt: string;
  active: boolean;
  restaurantId: string | null;
  zoneId: string | null;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  type: "FLASH_SALE" | "COMBO" | "DISCOUNT" | "CAMPAIGN";
  value: string;
  restaurantId: string | null;
  channel: string[];
  startAt: string;
  endAt: string;
  status: "DRAFT" | "SCHEDULED" | "LIVE" | "ENDED";
}

export interface LoyaltyLevel {
  id: string;
  name: string;
  minPoints: number;
  benefit: string;
  color: string;
}

export interface LoyaltyAccount {
  id: string;
  ownerId: string;
  points: number;
  levelId: string;
  lifetimePoints: number;
}

export interface LoyaltyTransaction {
  id: string;
  accountId: string;
  points: number;
  label: string;
  at: string;
  type?: "EARN" | "REDEEM" | "ADJUST";
  refId?: string | null;
}

export interface RewardRule {
  /** Points earned per currency spent (e.g. 1 point per Rs. 10). */
  perNpr: number;
  /** Points needed to redeem Rs. 1 off the bill. */
  redeemRate: number;
  minRedeem: number;
}

export interface CorporateAccount {
  id: string;
  company: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  employees: number;
  budgetMonthly: number;
  mealLimitPerDay: number;
  invoiceDay: number;
  status: "ACTIVE" | "PENDING" | "SUSPENDED";
  spent?: number;
}

export interface CorporateEmployee {
  id: string;
  corporateId: string;
  name: string;
  email: string;
  department: string;
  dailyBudget: number;
  status: "ACTIVE" | "INACTIVE";
  spentThisMonth?: number;
}

export interface CorporateInvoice {
  id: string;
  corporateId: string;
  company: string;
  period: string;
  amount: number;
  status: "DRAFT" | "SENT" | "PAID" | "OVERDUE";
  dueAt: string;
}

export type ReviewStatus = "PENDING" | "PUBLISHED" | "FLAGGED" | "HIDDEN";

export interface Review {
  id: string;
  orderId: string;
  restaurantId: string;
  customerId: string | null;
  customerName: string;
  foodRating: number;
  restaurantRating: number;
  deliveryRating: number;
  comment: string;
  status: ReviewStatus;
  reply: { text: string; at: string } | null;
  at: string;
}

export type TicketStatus = "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED";

export interface SupportTicket {
  id: string;
  category: string;
  subject: string;
  description: string;
  customerName: string;
  customerId: string | null;
  status: TicketStatus;
  priority: "LOW" | "MEDIUM" | "HIGH";
  replies: { author: string; text: string; at: string }[];
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannel = "IN_APP" | "PUSH" | "EMAIL" | "SMS" | "WHATSAPP";

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  channel: NotificationChannel[];
  read: boolean;
  at: string;
  link: string | null;
  type?: string;
}

export interface NotificationTypeMeta {
  key: string;
  label: string;
  desc: string;
  emoji: string;
}

export const NOTIFICATION_TYPES: NotificationTypeMeta[] = [
  { key: "new_order", label: "New order", desc: "A customer places an order at your restaurant", emoji: "🍜" },
  { key: "order_cancelled", label: "Order cancelled", desc: "A placed order was cancelled by the customer", emoji: "🚫" },
  { key: "payment", label: "Payment", desc: "Payment received for an order or subscription", emoji: "💳" },
  { key: "settlement", label: "Settlement", desc: "Payouts credited to your bank account", emoji: "🏦" },
  { key: "low_stock", label: "Low stock", desc: "An ingredient drops below its safety threshold", emoji: "📦" },
  { key: "price_increase", label: "Ingredient price increase", desc: "A supplier raised the price of an ingredient", emoji: "📈" },
  { key: "review", label: "Review", desc: "A customer rated or reviewed your food", emoji: "⭐" },
  { key: "promotion_ending", label: "Promotion ending", desc: "A coupon or flash sale is about to expire", emoji: "⏳" },
  { key: "staff_issue", label: "Staff issue", desc: "Late check-in, schedule conflict or shift alert", emoji: "👷" },
  { key: "insight", label: "Business insight", desc: "Weekly trends, placement and revenue signals", emoji: "📊" },
];

export const NOTIFICATION_TYPE_KEYS = ["new_order", "order_cancelled", "payment", "settlement", "low_stock", "price_increase", "review", "promotion_ending", "staff_issue", "insight"] as const;

export type NotificationPrefsRow = Record<NotificationChannel, boolean>;

export interface NotificationPrefs {
  restaurantId: string;
  rows: Record<string, NotificationPrefsRow>;
}

export interface AuditLog {
  id: string;
  actorName: string;
  action: string;
  resource: string;
  detail: string;
  ip: string;
  at: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  highlight: boolean;
  features: string[];
  cta: string;
}

export interface Subscription {
  id: string;
  restaurantId: string;
  planId: string;
  status: "TRIAL" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
  startedAt: string;
  renewsAt: string;
}

export interface AppSettings {
  trustStats: {
    restaurants: number;
    dailyOrders: number;
    deliveryPartners: number;
    customers: number;
    cities: number;
    partnerBusinesses: number;
    configured: boolean;
  };
  site: {
    name: string;
    tagline: string;
    heroHeadline: string;
    heroSubheadline: string;
    supportPhone: string;
    supportEmail: string;
    address: string;
  };
  commissionDefaults: {
    restaurantPct: number;
    riderPct: number;
  };
  currency: "NPR";
}