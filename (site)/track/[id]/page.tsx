import type { Metadata } from "next";
import { TrackOrder } from "@/components/order/track-order";

export const metadata: Metadata = {
  title: "Track order",
  description: "Follow your Foodailo order from the kitchen to your door in real time.",
  robots: { index: false, follow: false },
};

export default async function TrackOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TrackOrder orderId={decodeURIComponent(id)} />;
}
