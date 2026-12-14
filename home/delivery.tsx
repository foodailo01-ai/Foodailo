import { Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Flame, LayoutDashboard, Boxes, Bike, Users, LineChart, QrCode, Route, Radar, Timer, BarChart3 } from "lucide-react";

export function CloudKitchen() {
  return (
    <Section id="cloud-kitchen" className="bg-ink-900 text-white">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <Badge tone="dark" className="mb-4 border-brand-500/40 bg-brand-500/10 text-brand-300">
            <Flame className="h-3.5 w-3.5" /> Foodailo Cloud Kitchen
          </Badge>
          <h2 className="h-display text-3xl leading-tight text-white sm:text-4xl">Launch Your Cloud Kitchen With Foodailo</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-300">
            Start with one burner and one menu. Foodailo gives a cloud kitchen everything a full restaurant gets —
            digital menu, orders, costing, inventory, riders and analytics — without the rent.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-3 text-sm text-ink-200">
            {[
              { icon: LayoutDashboard, label: "Kitchen dashboard" },
              { icon: QrCode, label: "Digital menu" },
              { icon: LineChart, label: "Order management" },
              { icon: Flame, label: "Recipe costing" },
              { icon: Boxes, label: "Inventory" },
              { icon: Users, label: "Staff" },
              { icon: Bike, label: "Delivery network" },
              { icon: BarChart3, label: "Sales analytics" },
            ].map((f) => (
              <li key={f.label} className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-brand-400">
                  <f.icon className="h-4 w-4" />
                </span>
                {f.label}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button href="/register/restaurant" size="lg" variant="primary">
              Start a Cloud Kitchen
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <p className="mb-4 text-sm font-semibold text-white">How a cloud kitchen day works</p>
          <div className="space-y-3">
            {[
              { time: "08:00", title: "Menu goes live", desc: "Digital menu published with today's availability." },
              { time: "11:45", title: "First order wave", desc: "Orders routed straight to kitchen screen." },
              { time: "13:20", title: "Peak service", desc: "Rider auto-assignment based on distance & load." },
              { time: "21:00", title: "Auto-close", desc: "Menu closed, wastage logged, day reconciled." },
            ].map((r) => (
              <div key={r.time} className="flex gap-4 rounded-xl bg-white/5 p-3.5">
                <span className="font-mono text-xs font-bold text-brand-400">{r.time}</span>
                <div>
                  <p className="text-sm font-semibold text-white">{r.title}</p>
                  <p className="text-xs text-ink-300">{r.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

export function DeliveryBlurb() {
  return (
    <Section className="py-10">
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: Radar,
            title: "Smart rider assignment",
            desc: "Assigns by distance, availability, workload and zone — automatically.",
          },
          {
            icon: Route,
            title: "Live delivery tracking",
            desc: "Restaurant → Rider → Customer. Statuses reflect reality in realtime.",
          },
          {
            icon: Timer,
            title: "Delivery analytics",
            desc: "Prep time, rider wait, distance and completion rates, per zone.",
          },
        ].map((f) => (
          <div key={f.title} className="flex items-start gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <f.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-ink-900">{f.title}</p>
              <p className="mt-1 text-sm text-ink-500">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}