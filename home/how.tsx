import { Section, SectionHeading } from "@/components/site/section";
import { UtensilsCrossed, Soup, Bike, Briefcase } from "lucide-react";

const FLOWS = [
  {
    icon: UtensilsCrossed,
    title: "Customer",
    desc: "Hungry? We keep it effortless.",
    tag: "MARKETPLACE",
    steps: ["Discover", "Order", "Track", "Enjoy", "Earn rewards"],
  },
  {
    icon: Soup,
    title: "Restaurant",
    desc: "Run the whole business, not just orders.",
    tag: "SAAS + OS",
    steps: ["Register", "Add menu", "Receive orders", "Prepare", "Grow"],
  },
  {
    icon: Bike,
    title: "Rider",
    desc: "Deliver food, earn on your schedule.",
    tag: "DELIVERY NETWORK",
    steps: ["Register", "Get assignment", "Pickup", "Deliver", "Earn"],
  },
  {
    icon: Briefcase,
    title: "Business",
    desc: "Food for your whole office, budget-smart.",
    tag: "CORPORATE",
    steps: ["Create account", "Set food policy", "Employees order", "Programme controls", "Monthly billing"],
  },
];

export function HowItWorks() {
  return (
    <Section id="how">
      <SectionHeading
        eyebrow="How Foodailo works"
        title="One ecosystem. Four journeys."
        description="Foodailo connects every side of the food economy on a single platform — customers, restaurants, cloud kitchens, riders and businesses."
      />
      <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {FLOWS.map((f, idx) => (
          <div key={f.title} className="group relative rounded-2xl border border-ink-100 bg-white p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-soft">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                <f.icon className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-500">{f.tag}</span>
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-ink-900">{idx + 1}. {f.title}</h3>
            <p className="mt-1 text-sm text-ink-500">{f.desc}</p>
            <ol className="mt-5 space-y-2">
              {f.steps.map((s, i) => (
                <li key={s} className="flex items-center gap-2.5 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cream text-xs font-bold text-brand-600">{i + 1}</span>
                  <span className="font-medium text-ink-700">{s}</span>
                  {i < f.steps.length - 1 && <span className="ml-auto h-px flex-1 bg-ink-100" />}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </Section>
  );
}