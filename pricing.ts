import type { Coupon } from "@/lib/types/commerce";

export const TAX_RATE = 0.05;
export const SERVICE_FEE_THRESHOLD = 500;
export const SERVICE_FEE_STANDARD = 10;
export const SERVICE_FEE_HIGH = 20;
export const FREE_DELIVERY_FALLBACK = 600;

export type PricedOrderType = "DELIVERY" | "TAKEAWAY" | "DINE_IN" | "CORPORATE";

export type FoodCostStatus = "HEALTHY" | "ATTENTION" | "CRITICAL";

/** Relative tolerance over the kitchen target before a dish is flagged CRITICAL. */
export const FOOD_COST_ATTENTION_FACTOR = 1.15;

/**
 * The one food-cost banding rule. Shared by the API and every screen so a dish
 * can never be graded differently depending on where you look.
 */
export function foodCostStatus(foodCostPct: number, target: number): FoodCostStatus {
  if (foodCostPct <= target) return "HEALTHY";
  if (foodCostPct <= target * FOOD_COST_ATTENTION_FACTOR) return "ATTENTION";
  return "CRITICAL";
}

/** Signed headroom in percentage points: negative means over target. */
export function foodCostHeadroom(foodCostPct: number, target: number): number {
  return Math.round((target - foodCostPct) * 10) / 10;
}

/**
 * What a target means in money: the margin a dish actually makes at its current
 * price, and the price/margin it would need to sit exactly on the target.
 */
export function foodCostTargetView(price: number, totalCost: number, target: number) {
  const marginPct = price > 0 ? Math.round(((price - totalCost) / price) * 1000) / 10 : 0;
  // Price at which totalCost would be exactly `target` percent of the sell price.
  const priceAtTarget = target > 0 ? Math.round((totalCost / (target / 100)) * 100) / 100 : 0;
  const marginAtTarget = Math.round((priceAtTarget - totalCost) * 100) / 100;
  return {
    margin: Math.round((price - totalCost) * 100) / 100,
    marginPct,
    priceAtTarget,
    marginAtTarget,
    /** Rupees the price must move to reach the target; negative means raise it. */
    priceGap: Math.round((priceAtTarget - price) * 100) / 100,
  };
}

/**
 * What a target means in margin terms, and the margin each status band allows.
 * Lets the UI answer "if I set 38%, what margin am I promising?" without the
 * caller re-deriving the band edges.
 */
export function foodCostTargetBands(target: number) {
  const criticalPct = Math.round(target * FOOD_COST_ATTENTION_FACTOR * 10) / 10;
  return {
    target,
    criticalPct,
    /** margin % a dish keeps at exactly the target */
    marginAtTarget: marginPctFromFoodCost(target),
    /** margin % floor once a dish drifts into ATTENTION */
    marginAtCritical: marginPctFromFoodCost(criticalPct),
    healthy: { upToPct: target, marginFromPct: marginPctFromFoodCost(target) },
    attention: { upToPct: criticalPct, marginFromPct: marginPctFromFoodCost(criticalPct) },
    critical: { abovePct: criticalPct, marginBelowPct: marginPctFromFoodCost(criticalPct) },
  };
}

/**
 * Gross margin % left once ingredient + packaging cost is taken off the selling
 * price. A 38% food cost target is the same statement as a 62% gross margin.
 */
export function marginPctFromFoodCost(foodCostPct: number): number {
  return Math.round((100 - foodCostPct) * 10) / 10;
}

/** Selling price a dish needs at a given food-cost target to hit it exactly. */
export function priceForFoodCostTarget(totalCost: number, target: number): number {
  if (target <= 0) return 0;
  return Math.round((totalCost / (target / 100)) * 100) / 100;
}

export interface PricingZone {
  deliveryFee: number;
  freeDeliveryAbove?: number | null;
  minOrder?: number | null;
}

export interface PricingInput {
  itemSubtotal: number;
  orderType: PricedOrderType;
  restaurantDeliveryFee: number;
  restaurantId?: string | null;
  zone?: PricingZone | null;
  coupon?: Coupon | null;
  pointsRedeemed?: number;
  now?: string;
}

export interface PriceBreakdown {
  itemSubtotal: number;
  deliveryFee: number;
  serviceFee: number;
  tax: number;
  discount: number;
  pointsRedeemed: number;
  total: number;
  couponError: string | null;
}

export function resolveMinOrder(restaurantMinOrder: number, zone?: PricingZone | null): number {
  return Math.max(restaurantMinOrder, zone?.minOrder ?? 0);
}

export function resolveDeliveryFee(itemSubtotal: number, orderType: PricedOrderType, restaurantDeliveryFee: number, zone?: PricingZone | null): number {
  if (orderType === "DINE_IN" || orderType === "TAKEAWAY") return 0;
  const freeAbove = zone?.freeDeliveryAbove ?? FREE_DELIVERY_FALLBACK;
  if (itemSubtotal >= freeAbove) return 0;
  return zone ? zone.deliveryFee : restaurantDeliveryFee;
}

export function couponRejection(coupon: Coupon, itemSubtotal: number, opts?: { restaurantId?: string | null; now?: string }): string | null {
  const now = opts?.now ?? new Date().toISOString();
  if (!coupon.active) return `Coupon ${coupon.code} is not valid.`;
  if (coupon.usedCount >= coupon.usageLimit) return `Coupon ${coupon.code} has reached its usage limit.`;
  if (coupon.startAt > now || coupon.endAt < now) return `Coupon ${coupon.code} is not valid right now.`;
  if (itemSubtotal < coupon.minOrder) return `${coupon.code} needs a minimum order of Rs. ${coupon.minOrder}.`;
  if (coupon.restaurantId && opts?.restaurantId && coupon.restaurantId !== opts.restaurantId)
    return `${coupon.code} only works at another restaurant.`;
  return null;
}

export function quoteOrder(input: PricingInput): PriceBreakdown {
  const { itemSubtotal, orderType, restaurantDeliveryFee, restaurantId, zone = null, coupon = null, now } = input;

  const deliveryFee = resolveDeliveryFee(itemSubtotal, orderType, restaurantDeliveryFee, zone);
  const serviceFee = itemSubtotal > SERVICE_FEE_THRESHOLD ? SERVICE_FEE_HIGH : SERVICE_FEE_STANDARD;
  const tax = Math.round(itemSubtotal * TAX_RATE);

  let discount = 0;
  let couponError: string | null = null;
  if (coupon) {
    couponError = couponRejection(coupon, itemSubtotal, { restaurantId, now });
    if (!couponError) {
      if (coupon.type === "PERCENT") discount = Math.min(Math.round((itemSubtotal * coupon.value) / 100), coupon.maxDiscount ?? itemSubtotal);
      else if (coupon.type === "FIXED") discount = Math.min(coupon.value, itemSubtotal);
      else if (coupon.type === "FREE_DELIVERY") discount = deliveryFee;
      discount = Math.floor(Math.min(discount, itemSubtotal + deliveryFee + serviceFee));
    }
  }

  const beforePoints = itemSubtotal + deliveryFee + serviceFee + tax - discount;
  const pointsRedeemed = Math.min(Math.max(0, Math.floor(Number(input.pointsRedeemed) || 0)), Math.max(0, beforePoints));

  return {
    itemSubtotal,
    deliveryFee,
    serviceFee,
    tax,
    discount,
    pointsRedeemed,
    total: Math.max(0, beforePoints - pointsRedeemed),
    couponError,
  };
}
