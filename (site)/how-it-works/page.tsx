import type { Metadata } from "next";
import { HowItWorks } from "@/components/home/how";
import { Section, SectionHeading } from "@/components/site/section";
import { Badge } from "@/components/ui/misc";
import { CheckCircle2, Circle, Bike, ClipboardCheck } from "lucide-react";

export const metadata: Metadata = { title: "How It Works" };

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">The full journey</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">How Foodailo Works</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Every side of the food economy connects through one intelligence layer — from a customer's first search to
            a restaurant's weekly profit report.
          </p>
        </div>
      </section>

      <HowItWorks />

      <Section id="lifecycle">
        <SectionHeading
          eyebrow="Order lifecycle"
          title="Every order moves through a tracked lifecycle"
          description="Each status change is a timestamped event. Customers, restaurants and riders see the same single version of the truth in real time."
        />
        <div className="mx-auto mt-10 max-w-4xl">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              "Pending",
              "Confirmed",
              "Preparing",
              "Ready",
              "Rider Assigned",
              "Picked Up",
              "On The Way",
              "Delivered",
            ].map((s, i) => (
              <div key={s} className="flex items-center gap-2.5 rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  {i === 7 ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                </span>
                <span className="text-sm font-semibold text-ink-800">{s}</span>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-ink-400">
            Cancelled · Failed · Refunded are terminal states — every change is logged to audit history.
          </p>
        </div>
      </Section>

      <Section id="real-time" className="bg-cream">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ClipboardCheck,
              title: "Realtime by default",
              desc: "Restaurant receives an order → dashboard updates instantly. Rider accepts → customer sees the rider immediately. WebSocket-ready architecture.",
            },
            {
              icon: Bike,
              title: "Rider assignment engine",
              desc: "Distance, availability, current workload and delivery zone all feed the automatic assignment decision.",
            },
            {
              icon: CheckCircle2,
              title: "Single source of truth",
              desc: "One backend API powers the web and the mobile apps. No duplicated logic, no drift.",
            },
          ].map((c) => (
            <div key={c.title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <c.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-semibold text-ink-900">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{c.desc}</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}