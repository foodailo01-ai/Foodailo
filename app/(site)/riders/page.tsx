import type { Metadata } from "next";
import { Riders } from "@/components/home/riders";
import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Bike, BadgeCheck, Gift } from "lucide-react";
import { RiderApplyForm } from "@/components/riders/apply-form";

export const metadata: Metadata = { title: "For Riders" };

const REQUIREMENTS = [
  { title: "Valid citizenship", desc: "Identity verification through Foodailo KYC." },
  { title: "Vehicle & license", desc: "Scooter, motorbike or e-bicycle that you own or control." },
  { title: "Smartphone", desc: "The Foodailo Rider app runs on any modern Android phone." },
  { title: "INS card", desc: "Delivery usage requires a valid insurance card (catches injuries + cargo)." },
];

export default function RidersPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">Delivery Partners</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Earn With Foodailo</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Work when you want, see earnings before you accept, and get paid every week. KYC-verified, training-included,
            and backed by a fair, transparent system.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button href="/login?role=RIDER" size="lg">Become a Rider</Button>
          </div>
        </div>
      </section>

      <Riders />

      <Section id="payout">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Bike className="h-5 w-5" /></span>
            <h3 className="font-display text-lg font-semibold text-ink-900">Fare transparency</h3>
            <p className="mt-2 text-sm text-ink-500">Every offer shows distance and fare before you accept. No surprises, no rating pressure tricks.</p>
          </div>
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success"><Gift className="h-5 w-5" /></span>
            <h3 className="font-display text-lg font-semibold text-ink-900">Incentives</h3>
            <p className="mt-2 text-sm text-ink-500">Peak-hour bonuses, delivery streaks and weekly performance incentives — configurable by Foodailo admin.</p>
          </div>
          <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><BadgeCheck className="h-5 w-5" /></span>
            <h3 className="font-display text-lg font-semibold text-ink-900">Weekly payout</h3>
            <p className="mt-2 text-sm text-ink-500">Earnings land in your Foodailo Wallet or bank account every week. History stays in the rider dashboard.</p>
          </div>
        </div>
      </Section>

      <Section id="requirements" className="bg-cream">
        <SectionHeading eyebrow="Getting started" title="What you need to deliver" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {REQUIREMENTS.map((r, i) => (
            <div key={r.title} className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <p className="text-xs font-bold text-brand-600">0{i + 1}</p>
              <p className="mt-1 font-semibold text-ink-900">{r.title}</p>
              <p className="mt-1 text-sm text-ink-500">{r.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="apply">
        <div className="mx-auto max-w-2xl">
          <SectionHeading eyebrow="Join the fleet" title="Apply to deliver with Foodailo" />
          <div className="mt-8">
            <RiderApplyForm />
          </div>
        </div>
      </Section>
    </>
  );
}