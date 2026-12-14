export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PREPARING"
  | "READY"
  | "RIDER_ASSIGNED"
  | "PICKED_UP"
  | "ON_THE_WAY"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED"
  | "REFUNDED";

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "RIDER_ASSIGNED",
  "PICKED_UP",
  "ON_THE_WAY",
  "DELIVERED",
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready",
  RIDER_ASSIGNED: "Rider Assigned",
  PICKED_UP: "Picked Up",
  ON_THE_WAY: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  FAILED: "Failed",
  REFUNDED: "Refunded",
};

export type PaymentStatus =
  | "PENDING"
  | "AUTHORIZED"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Pending",
  AUTHORIZED: "Authorized",
  PAID: "Paid",
  FAILED: "Failed",
  REFUNDED: "Refunded",
  PARTIALLY_REFUNDED: "Partially Refunded",
};

export interface OrderItemLine {
  itemId: string;
  name: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  variation: string | null;
  addons: string[];
}

export interface OrderEvent {
  id: string;
  at: string;
  from: OrderStatus;
  to: OrderStatus;
  note?: string;
}

/** A bill shared between friends / payment partners. */
export type SplitMode = "equal" | "items";

export interface PaymentPartner {
  id: string;
  name: string;
  phone?: string | null;
  amount: number;
  /** Order item indexes this partner is paying for (items mode). */
  itemIndexes: number[];
  paid: boolean;
  paidAt?: string | null;
  method?: string | null;
}

export interface OrderSplit {
  mode: SplitMode;
  createdAt: string;
  createdBy?: string | null;
  parts: PaymentPartner[];
  note?: string | null;
}

export interface Order {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  riderId: string | null;
  riderName: string | null;
  status: OrderStatus;
  items: OrderItemLine[];
  itemSubtotal: number;
  deliveryFee: number;
  serviceFee: number;
  discount: number;
  couponId: string | null;
  total: number;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  orderType: "DELIVERY" | "TAKEAWAY" | "DINE_IN" | "CORPORATE";
  tableNo: number | null;
  deliveryAddress: string | null;
  kitchenDelayedAt: string | null;
  deliveryZoneId: string | null;
  placedAt: string;
  confirmedAt: string | null;
  deliveredAt: string | null;
  note: string | null;
  events: OrderEvent[];
  riderRating: number | null;
  restaurantRating: number | null;
  tax?: number;
  riderPayout?: number;
  loyaltyPointsEarned?: number;
  loyaltyRedeemed?: number;
  corporateId?: string | null;
  employeeId?: string | null;
  deliveryDistanceKm?: number;
  estimatedAt?: string | null;
  pickupEta?: string | null;
  deliveryEta?: string | null;
  split?: OrderSplit | null;
}