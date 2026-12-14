import type { Metadata } from "next";
import { RestaurantSaaS } from "@/components/home/restaurant";
import { GrowthProgram } from "@/components/home/growth";
import { QrOrdering } from "@/components/home/closing";
import { Verified } from "@/components/home/verified";
import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Check } from "lucide-react";

export const metadata: Metadata = { title: "For Restaurants" };

const ONBOARDING = [
  "Business information",
  "Owner information",
  "Location",
  "Documents",
  "Bank / payment",
  "Restaurant images",
  "Menu",
  "Delivery settings",
  "Verification",
  "Approval",
];

export default function RestaurantsPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="dark" className="mb-4">FOODAILO RESTAURANT OS</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Run Your Restaurant From One Dashboard.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Orders, menu, inventory, food costing, staff, CRM, marketing and analytics — multi-tenant, fully isolated,
            and built to scale from one cloud kitchen to a national chain.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button href="/register/restaurant" size="lg">Register Restaurant</Button>
            <Button href="/pricing" size="lg" variant="outline">See Pricing</Button>
          </div>
        </div>
      </section>

      <RestaurantSaaS />

      <Section id="onboarding">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Onboarding"
              title="From registration to first order in 10 guided steps"
              description="Restaurant applications flow through Pending → Under Review → Approved → Rejected (or Suspended). Status is always visible to the owner."
            />
            <div className="mt-8">
              <Button href="/register/restaurant" size="lg">Start the 10-step onboarding</Button>
            </div>
          </div>
          <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
            <ol className="grid grid-cols-2 gap-3">
              {ONBOARDING.map((s, i) => (
                <li key={s} className="flex items-center gap-2.5 rounded-xl border border-ink-100 bg-cream/60 px-3.5 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{i + 1}</span>
                  <span className="text-sm font-medium text-ink-800">{s}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-center gap-2 text-xs text-ink-400">
              <Check className="h-3.5 w-3.5 text-success" /> Document verification is done by Foodailo admin before the account goes live.
            </p>
          </div>
        </div>
      </Section>

      <GrowthProgram />

      <QrOrdering />

      <Verified />

      <Section id="subscription" className="bg-cream">
        <SectionHeading
          eyebrow="Pricing"
          title="Start free, scale with your restaurant"
          description="Transparent SaaS plans with configurable prices. 14-day Professional trial for every new restaurant."
        />
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button href="/pricing" size="lg">Compare Plans</Button>
        </div>
      </Section>
    </>
  );
}