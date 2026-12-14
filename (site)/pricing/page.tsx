import type { Metadata } from "next";
import { PricingPlans } from "@/components/pricing/pricing-plans";
import { Badge } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Pricing" };

export default function PricingPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="dark" className="mb-4">FOODAILO RESTAURANT OS</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Simple, transparent pricing</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Start free. Upgrade as your restaurant grows. Every price is configurable from the Foodailo admin panel.
          </p>
        </div>
      </section>
      <section className="pb-16 sm:pb-24">
        <div className="container-x">
          <PricingPlans />
        </div>
      </section>
    </>
  );
}