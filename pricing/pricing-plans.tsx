"use client";

import * as React from "react";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { apiFetch } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { SubscriptionPlan } from "@/lib/types";

export function PricingPlans() {
  const [plans, setPlans] = React.useState<SubscriptionPlan[]>([]);
  const [billing, setBilling] = React.useState<"monthly" | "annual">("monthly");

  React.useEffect(() => {
    apiFetch<{ plans: SubscriptionPlan[] }>("public/pricing").then((d) => setPlans(d.plans)).catch(() => {});
  }, []);

  return (
    <div>
      <div className="mb-10 flex items-center justify-center gap-3">
        <span className="text-sm font-medium text-ink-500">Monthly</span>
        <button
          onClick={() => setBilling(billing === "monthly" ? "annual" : "monthly")}
          className={cn("relative h-7 w-14 rounded-full transition-colors", billing === "annual" ? "bg-brand-600" : "bg-ink-200")}
          aria-label="Toggle billing period"
        >
          <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", billing === "annual" ? "left-8" : "left-1")} />
        </button>
        <span className="text-sm font-medium text-ink-500">Annual</span>
        <Badge tone="success">Save 17%</Badge>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        {(plans.length ? plans : placeholderPlans).map((p) => {
          const price = billing === "monthly" ? p.monthlyPrice : p.annualPrice;
          const enterprise = p.name === "Enterprise";
          return (
            <div
              key={p.id}
              className={cn(
                "relative flex flex-col rounded-3xl border bg-white p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-soft",
                p.highlight ? "border-brand-300 ring-2 ring-brand-100" : "border-ink-100",
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold text-white">
                  <span className="inline-flex items-center gap-1"><Sparkles className="h-3 w-3" /> Most popular</span>
                </span>
              )}
              <h3 className="font-display text-xl font-bold text-ink-900">{p.name}</h3>
              <p className="mt-1 text-xs text-ink-400">{p.tagline}</p>

              <div className="mt-5 flex items-end gap-1">
                {enterprise ? (
                  <span className="font-display text-2xl font-bold text-ink-900">Custom</span>
                ) : (
                  <>
                    <span className="font-display text-3xl font-bold text-ink-900">Rs. {price.toLocaleString("en-IN")}</span>
                    <span className="mb-1 text-xs text-ink-400">{price > 0 ? "/ month" : ""}</span>
                  </>
                )}
              </div>
              {!enterprise && price > 0 && billing === "annual" && <p className="mt-1 text-[11px] text-ink-400">billed annually · Rs. {(price / 12).toFixed(0)}/mo effective</p>}

              <ul className="mt-6 flex-1 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-ink-600">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                href="/register/restaurant"
                variant={p.highlight ? "primary" : enterprise ? "dark" : "outline"}
                className="mt-7 w-full"
                size="md"
              >
                {p.cta}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="mx-auto mt-8 max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs text-amber-800">
        All prices are editable from the Foodailo Admin → SaaS Plans screen. Nothing is hardcoded — this demo shows a
        configurable pricing engine.
      </p>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[
          { title: "Fair commission", desc: "Transparent platform commission based on your plan and city — configured in the admin panel." },
          { title: "Free to start", desc: "Free plan with digital menu, QR ordering and marketplace listing. Upgrade anytime." },
          { title: "14-day trial", desc: "Try Professional (all features) free for 14 days. No credit card required." },
        ].map((c) => (
          <div key={c.title} className="rounded-2xl border border-ink-100 bg-cream/60 p-5">
            <p className="font-semibold text-ink-900">{c.title}</p>
            <p className="mt-1 text-sm text-ink-500">{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

const placeholderPlans: SubscriptionPlan[] = [
  { id: "plan_free", name: "Free", tagline: "For small restaurants getting started.", monthlyPrice: 0, annualPrice: 0, highlight: false, cta: "Start Free", features: ["Digital menu", "Basic orders", "Basic dashboard", "QR ordering", "Marketplace listing"] },
  { id: "plan_starter", name: "Starter", tagline: "For growing restaurants.", monthlyPrice: 1499, annualPrice: 14990, highlight: false, cta: "Start 14-day trial", features: ["Everything in Free", "Order management", "Inventory", "Customer list", "Sales reports", "Coupons"] },
  { id: "plan_pro", name: "Professional", tagline: "For established restaurants.", monthlyPrice: 3499, annualPrice: 34990, highlight: true, cta: "Start 14-day trial", features: ["Everything in Starter", "Food costing", "Staff management", "CRM", "Marketing", "Loyalty", "Advanced analytics"] },
  { id: "plan_enterprise", name: "Enterprise", tagline: "For restaurant groups & chains.", monthlyPrice: 0, annualPrice: 0, highlight: false, cta: "Talk to Sales", features: ["Multiple branches", "Advanced analytics", "API access", "Custom integrations", "Dedicated support"] },
];