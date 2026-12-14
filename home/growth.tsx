import { Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import {
  ListOrdered,
  Calculator,
  Camera,
  Combine,
  Target,
  QrCode,
  Megaphone,
  LineChart,
  FileText,
  Rocket,
  Star,
} from "lucide-react";

const SERVICES = [
  { icon: ListOrdered, title: "Menu optimization", desc: "Reorder by margin, not habit." },
  { icon: Calculator, title: "Food costing", desc: "Know every item's true cost." },
  { icon: Camera, title: "Menu photography", desc: "Photos that actually sell." },
  { icon: Combine, title: "Combo design", desc: "Raise AOV with smart combos." },
  { icon: Target, title: "Pricing strategy", desc: "Data-backed pricing tools." },
  { icon: QrCode, title: "Digital menu & QR", desc: "Scan. Order. Eat. On table." },
  { icon: Megaphone, title: "Marketing campaigns", desc: "Coupons, flash sales, push." },
  { icon: LineChart, title: "Customer analytics", desc: "Know who to market to." },
  { icon: FileText, title: "Sales reports", desc: "Plain-language daily reports." },
  { icon: Rocket, title: "Promotions", desc: "Launch offers in minutes." },
  { icon: Star, title: "Review management", desc: "Turn feedback into ratings." },
  { icon: BarIcon, title: "Growth consulting", desc: "A team that wants you to win." },
];

function BarIcon(props: React.ComponentProps<typeof LineChart>) {
  return <LineChart {...props} />;
}

export function GrowthProgram() {
  return (
    <Section id="growth" className="bg-cream">
      <div className="mb-10 max-w-3xl">
        <p className="eyebrow mb-3">
          <span className="inline-flex items-center gap-2">
            <Rocket className="h-4 w-4" /> Restaurant Growth Program
          </span>
        </p>
        <h2 className="h-display text-3xl leading-tight sm:text-4xl">
          Foodailo Doesn't Just Deliver Your Food. <span className="text-gradient">We Help Grow Your Restaurant.</span>
        </h2>
        <p className="mt-4 text-base text-ink-500 sm:text-lg">
          Restaurants don't need another tool list. They need leverage. The Growth Program pairs your dashboard data
          with hands-on guidance to lift your menus, margins and repeat orders.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {SERVICES.map((s) => (
          <div key={s.title} className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition-all hover:-translate-y-1 hover:shadow-soft">
            <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <s.icon className="h-5 w-5" />
            </span>
            <p className="font-semibold text-ink-900">{s.title}</p>
            <p className="mt-1 text-xs text-ink-500">{s.desc}</p>
          </div>
        ))}
      </div>
      <div className="mt-9 flex flex-wrap gap-3">
        <Button href="/register/restaurant" size="lg">
          Grow With Foodailo
        </Button>
        <Button href="/restaurants#growth" variant="outline" size="lg">
          Explore the program
        </Button>
      </div>
    </Section>
  );
}