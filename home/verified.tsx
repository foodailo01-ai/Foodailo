import { Section } from "@/components/site/section";
import { Badge } from "@/components/ui/misc";
import { ShieldCheck, PackageCheck, Timer, ThumbsUp, AlertTriangle, Rocket, ClipboardCheck, Box } from "lucide-react";

const STANDARDS = [
  { icon: Box, label: "Food hygiene", desc: "Onboarding + periodic quality checks." },
  { icon: PackageCheck, label: "Packaging quality", desc: "Keeps food hot, leak-free, presentable." },
  { icon: ClipboardCheck, label: "Order accuracy", desc: "Right items, right customisation, every time." },
  { icon: Timer, label: "Preparation time", desc: "Kitchen stays within promised prep windows." },
  { icon: ThumbsUp, label: "Customer rating", desc: "Sustained 4.5★+ minimum to keep the badge." },
  { icon: AlertTriangle, label: "Cancellation rate", desc: "Cancellations tracked per restaurant." },
  { icon: Rocket, label: "Delivery handover", desc: "Clean, verified handover to riders." },
  { icon: ShieldCheck, label: "Complaints", desc: "Escalated complaints affect eligibility." },
];

export function Verified() {
  return (
    <Section id="verified" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-64 w-[640px] -translate-x-1/2 rounded-full bg-brand-50 blur-3xl" />
      </div>
      <div className="relative grid items-center gap-10 lg:grid-cols-2">
        <div>
          <Badge tone="brand" className="mb-4">
            Trust system
          </Badge>
          <h2 className="h-display text-3xl leading-tight sm:text-4xl">Foodailo Verified Restaurants</h2>
          <p className="mt-4 max-w-xl text-base text-ink-500 sm:text-lg">
            Every metric below is computed from the database — ratings, prep times, cancellation rate and complaint
            history. Nothing is manual, nothing is for sale.
          </p>

          <div className="mt-6 flex items-center gap-4 rounded-2xl bg-ink-900 p-5 text-white">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15">
              <ShieldCheck className="h-8 w-8 text-success" />
            </span>
            <div>
              <p className="font-display text-xl font-bold">✓ Foodailo Verified</p>
              <p className="text-sm text-ink-300">Badge shown on partner cards and menus</p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {STANDARDS.map((s) => (
            <div key={s.label} className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cream text-brand-600">
                <s.icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink-900">{s.label}</p>
                <p className="mt-0.5 text-xs text-ink-500">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}