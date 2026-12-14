import { Badge } from "@/components/ui/misc";
import type { OrderStatus, PaymentStatus, RestaurantStatus, ReservationStatus } from "@/lib/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, "neutral" | "brand" | "warning" | "success" | "danger" | "info"> = {
    PENDING: "warning",
    CONFIRMED: "info",
    PREPARING: "brand",
    READY: "brand",
    RIDER_ASSIGNED: "info",
    PICKED_UP: "info",
    ON_THE_WAY: "info",
    DELIVERED: "success",
    CANCELLED: "danger",
    FAILED: "danger",
    REFUNDED: "neutral",
  };
  return <Badge tone={map[status]}>{status.replace(/_/g, " ")}</Badge>;
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const map: Record<PaymentStatus, "neutral" | "success" | "danger" | "warning"> = {
    PENDING: "warning",
    AUTHORIZED: "warning",
    PAID: "success",
    FAILED: "danger",
    REFUNDED: "neutral",
    PARTIALLY_REFUNDED: "warning",
  };
  const label = status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  return <Badge tone={map[status]}>{label}</Badge>;
}

export function RestaurantStatusBadge({ status }: { status: RestaurantStatus }) {
  const map: Record<RestaurantStatus, "neutral" | "warning" | "success" | "danger" | "info"> = {
    PENDING: "warning",
    UNDER_REVIEW: "info",
    APPROVED: "success",
    REJECTED: "danger",
    SUSPENDED: "danger",
  };
  return <Badge tone={map[status]}>{status.replace(/_/g, " ")}</Badge>;
}

export function GenericStatusBadge({ status, tone = "neutral" }: { status: string; tone?: "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark" }) {
  return <Badge tone={tone}>{status.replace(/_/g, " ")}</Badge>;
}

export function ReservationStatusBadge({ status }: { status: ReservationStatus }) {
  const map: Record<ReservationStatus, "neutral" | "brand" | "success" | "warning" | "danger" | "info"> = {
    REQUESTED: "warning",
    CONFIRMED: "info",
    SEATED: "brand",
    COMPLETED: "success",
    DECLINED: "danger",
    CANCELLED: "neutral",
    NO_SHOW: "danger",
  };
  const label = status.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  return <Badge tone={map[status]}>{label}</Badge>;
}