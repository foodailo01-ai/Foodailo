import type { Metadata } from "next";
import { Section, SectionHeading } from "@/components/site/section";
import { Badge } from "@/components/ui/misc";
import { ApplyForm } from "@/components/partner/apply-form";
import { Rocket, FileCheck, Smartphone, Banknote } from "lucide-react";

export const metadata: Metadata = { title: "Partner with Foodailo" };

const STEPS = [
  { title: "Apply online", desc: "Tell us about your restaurant. Reviewed by the Foodailo team within 48 hours.", icon: FileCheck },
  { title: "Onboarding checklist", desc: "KYC, licenses, menu, photos — a 10-step guided checklist, most restaurants finish in a week.", icon: Rocket },
  { title: "Go live in the app", desc: "Your menu appears on foodailo.com and the marketplace goes live in your area.", icon: Smartphone },
  { title: "Get paid", desc: "Weekly payouts, transparent commission, and real-time order + finance dashboards.", icon: Banknote },
];

export default function PartnerPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">Restaurant SaaS</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Grow Your Restaurant With Foodailo</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Discoverability, online ordering, QR dining, delivery, reservations, marketing, purchasing and finance — one platform for Nepal.
          </p>
        </div>
      </section>

      <Section id="apply">
        <div className="mx-auto max-w-3xl">
          <SectionHeading eyebrow="Apply" title="Start your application" />
          <div className="mt-8">
            <ApplyForm />
          </div>
        </div>
      </Section>

      <Section className="bg-cream" id="how">
        <SectionHeading eyebrow="How it works" title="From application to go-live" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><s.icon className="h-5 w-5" /></span>
              <p className="text-xs font-bold text-brand-600">STEP {i + 1}</p>
              <h3 className="mt-1 font-semibold text-ink-900">{s.title}</h3>
              <p className="mt-1 text-sm text-ink-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}