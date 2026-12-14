import type { Metadata } from "next";
import { Section, SectionHeading } from "@/components/site/section";
import { Badge } from "@/components/ui/misc";
import { getStore } from "@/lib/mock";
import { MapPin, Target, Handshake } from "lucide-react";

export const metadata: Metadata = { title: "About Foodailo" };

const VALUES = [
  { title: "Local", desc: "Built for Nepal's food economy. Neighborhood restaurants, local riders, Nepali palates." },
  { title: "Reliable", desc: "Tracked orders, measured delivery times, and a single version of the truth." },
  { title: "Transparent", desc: "No hidden commission surprises. Financials are auditable end-to-end." },
  { title: "Smart", desc: "Analytics, automation and AI recommendations power every decision." },
  { title: "Affordable", desc: "Free tiers, fair pricing, and SaaS plans that scale with growth." },
  { title: "Restaurant-friendly", desc: "We believe restaurants deserve your tools, your data, and your growth." },
];

export default function AboutPage() {
  const store = getStore();
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">
            <Target className="h-3.5 w-3.5" /> About Foodailo
          </Badge>
          <h1 className="h-display text-4xl sm:text-5xl">More Than Food Delivery.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Order food. Grow restaurants. Power local food businesses. Foodailo is a food technology SaaS ecosystem
            built in and for Nepal.
          </p>
        </div>
      </section>

      <Section>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="The mission"
              title="One platform for every side of the food economy"
              description="Foodailo started with a simple observation: restaurants were being squeezed by delivery marketplaces while being forced to stitch together half a dozen tools just to see their own numbers. So we built one ecosystem that combines a food marketplace, a restaurant operating system, a delivery network, loyalty and corporate food — and gives every restaurant owner the data they own, in one dashboard."
            />
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-ink-100 bg-cream/60 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white"><Handshake className="h-5 w-5" /></span>
              <p className="text-sm text-ink-600">
                <strong className="text-ink-900">Foodailo</strong> = Food Delivery + Restaurant SaaS + Restaurant Growth + Local Food Ecosystem.
              </p>
            </div>
          </div>
          <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
            <p className="mb-4 text-sm font-semibold text-ink-900">Where we start</p>
            <div className="space-y-3">
              {store.cities.slice(0, 6).map((c, i) => (
                <div key={c} className="flex items-center justify-between rounded-xl bg-cream px-4 py-3">
                  <span className="flex items-center gap-2.5 text-sm font-medium text-ink-800">
                    <MapPin className="h-4 w-4 text-brand-600" /> {c}
                  </span>
                  <Badge tone={i < 2 ? "success" : i === 2 ? "warning" : "neutral"}>
                    {i < 2 ? "Live" : i === 2 ? "Launching" : "Coming soon"}
                  </Badge>
                </div>
              ))}
            </div>
            <p className="mt-3 text-center text-xs text-ink-400">City expansion is admin-driven — no developers required.</p>
          </div>
        </div>
      </Section>

      <Section id="values" className="bg-cream">
        <SectionHeading eyebrow="What we stand for" title="Our brand values" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <h3 className="font-display text-lg font-semibold text-brand-700">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{v.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="careers">
        <div className="mx-auto max-w-3xl rounded-3xl bg-ink-900 p-8 text-center text-white sm:p-12">
          <SectionHeading title="Build the food ecosystem with us" />
          <p className="mx-auto mt-3 max-w-xl text-ink-300">
            We're hiring engineers, operations, restaurant success and rider experience roles. Start with proposals@foodailo.test.
          </p>
        </div>
      </Section>

      <Section id="legal-modals" className="bg-cream py-12">
        <div className="container-x grid gap-5 md:grid-cols-3">
          {[
            { id: "terms", title: "Terms of Service", lines: ["Scope of platform services", "Restaurant & rider responsibilities", "Fair commission and payout terms"] },
            { id: "privacy", title: "Privacy Policy", lines: ["What data we collect and why", "Data isolation across tenants", "Your rights and contact channel"] },
            { id: "refund", title: "Refund Policy", lines: ["Cancellation-before-prep full refund", "Wrong/failed items: instant credit", "All refunds create financial records"] },
          ].map((l) => (
            <div key={l.id} id={l.id} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <h3 className="font-display text-lg font-semibold text-ink-900">{l.title}</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-500">
                {l.lines.map((x) => (
                  <li key={x} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-500" /> {x}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-400">Full legal documents live in the CMS — editable by admins without code.</p>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}