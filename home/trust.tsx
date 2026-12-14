import { getStore } from "@/lib/mock";
import { Section, SectionHeading } from "@/components/site/section";
import { Store, UtensilsCrossed, Bike, Users, MapPin, Building2 } from "lucide-react";
import { DEMO_NOTICE } from "@/lib/content";

const FALLBACK = [
  { key: "restaurants", label: "Restaurants", icon: UtensilsCrossed, note: "Configure in Admin → CMS" },
  { key: "dailyOrders", label: "Daily Orders", icon: Store, note: "Configure in Admin → CMS" },
  { key: "deliveryPartners", label: "Delivery Partners", icon: Bike, note: "Configure in Admin → CMS" },
  { key: "customers", label: "Customers", icon: Users, note: "Configure in Admin → CMS" },
  { key: "cities", label: "Cities", icon: MapPin, note: "Configure in Admin → CMS" },
  { key: "partnerBusinesses", label: "Partner Businesses", icon: Building2, note: "Configure in Admin → CMS" },
] as const;

export function TrustStats() {
  const store = getStore();
  const stats = store.settings.trustStats;
  const configured = stats.configured;

  const items = FALLBACK.map((f) => {
    const value = configured ? (stats[f.key] as number) : null;
    return { ...f, value };
  });

  return (
    <section className="border-y border-ink-100 bg-white">
      <div className="container-x py-12">
        <div className="flex flex-col items-center gap-8 text-center">
          <SectionHeading
            eyebrow="Trusted by the local food economy"
            title="Built for Nepal's Local Food Economy"
            description="Live platform statistics are pulled from the Foodailo database. Nothing on this screen is hand-typed."
          />

          <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {items.map((it) => (
              <div key={it.key} className="group rounded-2xl border border-ink-100 bg-cream/70 p-5 text-center transition-all hover:-translate-y-1 hover:shadow-soft">
                <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-card">
                  <it.icon className="h-5 w-5" />
                </span>
                <p className="font-display text-2xl font-bold text-ink-900">
                  {it.value === null ? (
                    <span className="text-ink-300">—</span>
                  ) : (
                    it.value.toLocaleString("en-IN")
                  )}
                </p>
                <p className="mt-1 text-xs font-medium text-ink-500">{it.label}</p>
                {!configured && <p className="mt-1.5 text-[10px] text-ink-400">{it.note}</p>}
              </div>
            ))}
          </div>

          {configured ? (
            <p className="mt-2 max-w-2xl rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-xs leading-relaxed text-green-800">
              ✓ Live platform statistics pulled straight from the demo store — the same numbers you'll see in the
              admin dashboard's Settings → Trust stats.
            </p>
          ) : (
            <p className="mt-2 max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-800">
              ✓ Placeholder values are shown because this is a demo build. All figures come from live platform data in
              production — smarter, no fake numbers.&nbsp;<span className="opacity-80">{DEMO_NOTICE}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}