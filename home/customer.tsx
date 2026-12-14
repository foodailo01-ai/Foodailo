import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { FoodImage } from "@/components/ui/food-image";
import { Search, MapPin, ShoppingCart, TicketPercent, Wallet, Bike, RotateCcw, Heart, Star, Sparkles } from "lucide-react";

const FEATURES = [
  { icon: Search, label: "Restaurant discovery & search" },
  { icon: MapPin, label: "Location-based restaurants" },
  { icon: Star, label: "Menu browsing & ratings" },
  { icon: ShoppingCart, label: "Smart cart" },
  { icon: TicketPercent, label: "Coupons & offers" },
  { icon: Wallet, label: "Online payment & COD" },
  { icon: Bike, label: "Live order tracking" },
  { icon: RotateCcw, label: "Order history & reorder" },
  { icon: Heart, label: "Favorites" },
  { icon: Sparkles, label: "AI recommendations" },
];

export function CustomerPlatform() {
  return (
    <Section id="customer" className="bg-cream">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading
            align="left"
            eyebrow="The customer platform"
            title="Your Food. Your Way."
            description="Discover great local food, customise everything, pay your way, and watch every delivery live — then earn Foodailo Points on every order."
          />
          <ul className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.label} className="flex items-center gap-2.5 text-sm font-medium text-ink-700">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-card">
                  <f.icon className="h-3.5 w-3.5" />
                </span>
                {f.label}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/order" size="lg">
              Start Ordering
            </Button>
            <Button href="/login" variant="outline" size="lg">
              Demo Customer Login
            </Button>
          </div>
        </div>

        <div className="relative">
          <div className="mx-auto max-w-sm overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-2xl">
            <FoodImage hue="#E8590C" emoji="🥟" label="Kathmandu Momo House" ratio="aspect-[16/9]" className="rounded-none" />
            <div className="space-y-3 p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-display text-lg font-bold text-ink-900">Kathmandu Momo House</p>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> 4.7 · 892 reviews · 28 min
                  </div>
                </div>
                <Badge tone="brand">✓ Verified</Badge>
              </div>
              <div className="rounded-xl border border-ink-100 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Steam Chicken Momo (10)</span>
                  <span className="font-bold">Rs. 220</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-xs text-ink-400">
                  <span>×2 · Large + Extra chutney</span>
                  <span className="font-semibold text-ink-700">Rs. 565</span>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-sm">
                <span className="flex items-center gap-2 text-ink-500">
                  <Bike className="h-4 w-4 text-brand-600" /> Delivery · Rs. 30
                </span>
                <Badge tone="success">Rider assigned</Badge>
              </div>
              <Button href="/order" size="sm" className="w-full">
                Complete Order →
              </Button>
            </div>
          </div>
          <div className="absolute -left-2 top-8 hidden animate-float rounded-2xl bg-ink-900 px-4 py-3 text-white shadow-xl sm:block">
            <p className="text-[11px] text-ink-300">Foodailo Points</p>
            <p className="font-display text-lg font-bold text-brand-400">+24 pts</p>
          </div>
          <div className="absolute -right-2 bottom-8 hidden animate-float rounded-2xl border border-ink-100 bg-white px-4 py-3 shadow-xl sm:block" style={{ animationDelay: "1.2s" }}>
            <p className="text-[11px] text-ink-400">Rider ETA</p>
            <p className="font-display text-lg font-bold text-ink-900">12 min</p>
          </div>
        </div>
      </div>
    </Section>
  );
}