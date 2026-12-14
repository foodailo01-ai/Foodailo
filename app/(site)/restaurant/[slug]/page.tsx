import { RestaurantPublicProfile } from "@/components/site/restaurant-profile";

export default async function RestaurantProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <RestaurantPublicProfile slug={slug} />;
}