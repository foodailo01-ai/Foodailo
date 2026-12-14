export type RiderStatus = "INACTIVE" | "ONLINE" | "OFFLINE" | "ON_DELIVERY" | "SUSPENDED";

export interface Rider {
  id: string;
  userId: string;
  name: string;
  phone: string;
  city: string;
  vehicle: string;
  plateNumber: string;
  status: RiderStatus;
  rating: number;
  accepted: boolean;
  deliveriesCompleted: number;
  ratingAvg: number;
  earningsToday: number;
  deliveriesToday: number;
  onlineMinutesToday: number;
  acceptanceRate: number;
  completionRate: number;
  weeklyEarnings: number;
}

export interface Delivery {
  id: string;
  orderId: string;
  riderId: string | null;
  status: string;
  assignedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  restaurantName: string;
  address: string;
  zone: string;
  distanceKm: number;
  fare: number;
}

export interface RiderApplication {
  id: string;
  fullName: string;
  phone: string;
  city: string;
  vehicleType: "Scooter" | "Motorbike" | "E-bicycle" | "Cycle";
  submittedAt: string;
  status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";
  step: number;
  note?: string | null;
}

export interface DeliveryZone {
  id: string;
  city: string;
  zone: string;
  minKm: number;
  maxKm: number;
  deliveryFee: number;
  minOrder: number;
  freeDeliveryAbove: number | null;
  active: boolean;
}

export interface Payment {
  id: string;
  orderId: string;
  method: string;
  amount: number;
  status: "PENDING" | "AUTHORIZED" | "PAID" | "FAILED" | "REFUNDED" | "PARTIALLY_REFUNDED";
  gateway: string;
  at: string;
}

export interface Wallet {
  id: string;
  ownerId: string;
  ownerType: "CUSTOMER" | "RIDER" | "CORPORATE" | "FA";
  balance: number;
  currency: "NPR";
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: "TOPUP" | "CREDIT" | "DEBIT" | "REFUND" | "CASHBACK" | "PROMO" | "PAYOUT" | "LOYALTY";
  label: string;
  amount: number;
  balanceAfter: number;
  at: string;
  reference: string | null;
}

export type SettlementStatus = "SCHEDULED" | "PROCESSING" | "PAID";

export interface Settlement {
  id: string;
  number: string;
  restaurantId: string;
  periodStart: string;
  periodEnd: string;
  dueOn: string;
  orderCount: number;
  gmv: number;
  commissionPct: number;
  commission: number;
  deliveryFeeShare: number;
  adjustments: number;
  deductions: number;
  netPayout: number;
  status: SettlementStatus;
  payoutMethod: string;
  bankLast4: string;
  paidAt: string | null;
  orderIds?: string[];
}

export type ReservationStatus = "REQUESTED" | "CONFIRMED" | "SEATED" | "COMPLETED" | "DECLINED" | "CANCELLED" | "NO_SHOW";

export interface Reservation {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  date: string;
  time: string;
  guests: number;
  tableNo: number | null;
  occasion: string | null;
  note: string | null;
  status: ReservationStatus;
  createdAt: string;
  events: { id: string; at: string; from: ReservationStatus | null; to: ReservationStatus; note?: string }[];
}