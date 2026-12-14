export interface DataPoint {
  label: string;
  value: number;
}

export interface SeriesPoint {
  label: string;
  value: number;
}

export interface Kpi {
  id: string;
  label: string;
  value: string;
  change: number;
  hint: string;
}

export interface AdminKpis {
  totalOrders: number;
  todaysOrders: number;
  gmv: number;
  foodailoRevenue: number;
  restaurantRevenue: number;
  deliveryRevenue: number;
  commission: number;
  activeRestaurants: number;
  activeRiders: number;
  activeCustomers: number;
  cancellationRate: number;
  avgDeliveryTimeMin: number;
  avgOrderValue: number;
}

export interface AdminAnalytics {
  revenueTrend: SeriesPoint[];
  orderTrend: SeriesPoint[];
  customerGrowth: SeriesPoint[];
  cityPerformance: DataPoint[];
  categoryPerformance: DataPoint[];
  restaurantLeaderboard: { name: string; orders: number; gmv: number }[];
  hourDistribution: DataPoint[];
}

export interface RestaurantAnalytics {
  salesTrend: SeriesPoint[];
  hourDistribution: DataPoint[];
  topProducts: { name: string; qty: number; revenue: number }[];
  slowProducts: { name: string; qty: number }[];
  categoryMix: DataPoint[];
  customerRetention: SeriesPoint[];
}

export interface DeliveryStats {
  avgDeliveryTimeMin: number;
  restaurantWaitMin: number;
  riderWaitMin: number;
  avgDistanceKm: number;
  cancellationRate: number;
  failedRate: number;
}

export interface SupportStats {
  open: number;
  assigned: number;
  inProgress: number;
  waiting: number;
  resolvedToday: number;
  avgResolutionHours: number;
}

export interface FinanceStats {
  gmv: number;
  foodailoRevenue: number;
  restaurantRevenue: number;
  deliveryRevenue: number;
  commissionEarned: number;
  pendingPayout: number;
  walletLiability: number;
}