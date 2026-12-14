import { getStore } from "@/lib/mock";
import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Bike, Wallet, MapPin, BadgeCheck, Gauge, TrendingUp } from "lucide-react";

export function Riders() {
  const store = getStore();
  const demoRider = store.riders[0];

  return (
    <Section id="rider">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <SectionHeading
            align="left"
            eyebrow="The rider platform"
            title="Earn With Foodailo"
            description="Deliver on your schedule. See every fare before you accept, keep 100% transparent earnings, and get paid weekly to your wallet or bank."
          />
          <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              { icon: BadgeCheck, label: "KYC-verified onboarding" },
              { icon: MapPin, label: "Smart route navigation" },
              { icon: Bike, label: "Online / offline toggle" },
              { icon: Wallet, label: "Earnings & incentives" },
              { icon: TrendingUp, label: "Peak-hour bonus" },
              { icon: Gauge, label: "Acceptance & completion rate" },
            ].map((f) => (
              <li key={f.label} className="flex items-center gap-2.5 text-sm font-medium text-ink-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cream text-brand-600">
                  <f.icon className="h-3.5 w-3.5" />
                </span>
                {f.label}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/login?role=RIDER" size="lg">
              Become a Rider
            </Button>
            <Button href="/riders" variant="outline" size="lg">
              Rider details
            </Button>
          </div>
        </div>

        {/* Rider dashboard widget (demo) */}
        <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{demoRider.name.replace("Demo Rider", "DR")}</span>
              <div>
                <p className="font-display font-bold text-ink-900">{demoRider.name}</p>
                <p className="text-xs text-ink-400">Delivery partner · {demoRider.city}</p>
              </div>
            </div>
            <Badge tone="success">● Online</Badge>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-cream p-4">
              <p className="text-xs text-ink-500">Today's earnings</p>
              <p className="mt-1 font-display text-2xl font-bold text-success">Rs. {demoRider.earningsToday.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-2xl bg-cream p-4">
              <p className="text-xs text-ink-500">Deliveries today</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink-900">{demoRider.deliveriesToday}</p>
            </div>
            <div className="rounded-2xl bg-cream p-4">
              <p className="text-xs text-ink-500">Online hours</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink-900">{Math.round(demoRider.onlineMinutesToday / 60)}h {demoRider.onlineMinutesToday % 60}m</p>
            </div>
            <div className="rounded-2xl bg-cream p-4">
              <p className="text-xs text-ink-500">Acceptance</p>
              <p className="mt-1 font-display text-2xl font-bold text-ink-900">{demoRider.acceptanceRate}%</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-ink-900 px-4 py-3 text-white">
            <p className="text-sm">Weekly payout</p>
            <p className="font-display text-lg font-bold text-brand-400">Rs. {demoRider.weeklyEarnings.toLocaleString("en-IN")}</p>
          </div>
          <p className="mt-3 text-center text-[10px] text-ink-400">Demo rider data — marked as demo, never presented as live platform stats.</p>
        </div>
      </div>
    </Section>
  );
}