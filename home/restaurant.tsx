import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import {
  LayoutDashboard,
  Utensils,
  Package,
  Calculator,
  Boxes,
  Users,
  HeartHandshake,
  Megaphone,
  BarChart3,
} from "lucide-react";

const MODULES = [
  {
    icon: LayoutDashboard,
    name: "Dashboard",
    points: [
      "Today's sales & revenue",
      "Orders & average order value",
      "Best sellers & slow sellers",
      "Food cost & profit estimate",
      "Customer reviews & repeat rate",
    ],
  },
  {
    icon: Utensils,
    name: "Order Management",
    points: [
      "New orders → accepted → preparing",
      "Ready → picked up → delivered",
      "Cancellations handled with reasons",
      "Full status board for the whole team",
    ],
  },
  {
    icon: Package,
    name: "Menu Management",
    points: [
      "Categories, products & variations",
      "Add-ons, pricing & availability",
      "Time-based menus (lunch / dinner)",
      "Combo builder",
    ],
  },
  {
    icon: Calculator,
    name: "Food Cost Management",
    points: [
      "Ingredients, purchase price & recipe",
      "Portion cost & food cost %",
      "Selling price vs gross margin",
      "Per-dish cost breakdown",
    ],
  },
  {
    icon: Boxes,
    name: "Inventory",
    points: [
      "Stock in / stock out & low stock alerts",
      "Wastage tracking",
      "Purchases & suppliers",
      "Inventory valuation",
    ],
  },
  {
    icon: Users,
    name: "Staff Management",
    points: [
      "Employees, roles & attendance",
      "Shifts & leave",
      "Salary & payroll",
      "Performance metrics",
    ],
  },
  {
    icon: HeartHandshake,
    name: "Customer CRM",
    points: [
      "New vs repeat customers",
      "Favorite products & order frequency",
      "Customer lifetime value",
      "Reviews & complaints",
    ],
  },
  {
    icon: Megaphone,
    name: "Marketing",
    points: [
      "Coupons, discounts & combos",
      "Flash sales",
      "Push notifications & SMS",
      "Customer segments",
    ],
  },
  {
    icon: BarChart3,
    name: "Analytics",
    points: [
      "Daily / weekly / monthly / yearly",
      "Product performance",
      "Sales trends",
      "Delivery performance & retention",
    ],
  },
];

export function RestaurantSaaS() {
  return (
    <Section id="restaurant">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <Badge tone="dark" className="mb-4">
          FOODAILO RESTAURANT OS
        </Badge>
        <h2 className="h-display text-3xl leading-tight sm:text-4xl lg:text-[2.75rem]">
          Run Your Restaurant From <span className="text-gradient">One Dashboard.</span>
        </h2>
        <p className="mt-4 text-base text-ink-500 sm:text-lg">
          Orders, menu, inventory, food costing, staff, CRM, marketing and analytics — everything a restaurant needs to
          operate profitably. Multi-tenant and fully isolated per restaurant.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <div key={m.name} className="group rounded-2xl border border-ink-100 bg-white p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-soft">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                <m.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-semibold text-ink-900">{m.name}</h3>
            </div>
            <ul className="mt-4 space-y-1.5">
              {m.points.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-ink-500">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-500" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Button href="/register/restaurant" size="lg">
          Start Restaurant SaaS
        </Button>
        <Button href="/login?role=RESTAURANT_OWNER" variant="outline" size="lg">
          Try the Owner Dashboard
        </Button>
      </div>
    </Section>
  );
}