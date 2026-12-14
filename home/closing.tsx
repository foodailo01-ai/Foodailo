import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { QrCode, Camera, Star, ScanLine, } from "lucide-react";
import { TESTIMONIALS, CITY_BLOCKS } from "@/lib/content";
import { FaqAccordion } from "./faq";
import { Quote } from "lucide-react";

export function QrOrdering() {
  return (
    <Section id="qr">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <div className="relative mx-auto flex max-w-xs items-center justify-center rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-ink-100">
            <div className="absolute -top-5 rounded-full bg-ink-900 px-4 py-1.5 text-xs font-semibold text-white">Scan. Order. Eat.</div>
            <svg viewBox="0 0 120 120" className="h-56 w-56">
              {[
                [0, 0, 4],
                [0, 1, 4],
                [0, 2, 4],
                [1, 0, 4],
                [2, 0, 4],
                [0, 3, 4],
                [3, 0, 4],
                [0, 6, 4],
                [6, 0, 4],
                [0, 7, 4],
                [7, 0, 4],
                [0, 8, 4],
                [8, 0, 4],
                [3, 1, 4],
                [1, 3, 4],
                [8, 8, 4],
                [8, 7, 4],
                [7, 8, 4],
                [8, 6, 4],
                [6, 8, 4],
                [5, 5, 4],
                [6, 6, 4],
                [4, 3, 4],
                [3, 4, 4],
                [6, 3, 4],
                [7, 4, 4],
                [4, 7, 4],
                [5, 8, 4],
                [2, 6, 4],
                [1, 7, 4],
                [8, 3, 4],
                [7, 2, 4],
              ].map(([x, y], i) => (
                <rect key={i} x={x * 10 + 4} y={y * 10 + 4} width={4} height={4} fill="#111827" />
              ))}
              <rect x="8" y="8" width="36" height="36" fill="none" stroke="#111827" strokeWidth="6" rx="4" />
              <rect x="76" y="8" width="36" height="36" fill="none" stroke="#111827" strokeWidth="6" rx="4" />
              <rect x="8" y="76" width="36" height="36" fill="none" stroke="#111827" strokeWidth="6" rx="4" />
            </svg>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <SectionHeading
            align="left"
            eyebrow="QR ordering"
            title="Scan. Order. Eat."
            description="Every Foodailo restaurant generates QR codes for table ordering, takeaway, pickup, digital menus, reviews and loyalty registration. No app download needed."
          />
          <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              { icon: Camera, label: "Restaurant logo & name on the landing page" },
              { icon: ScanLine, label: "Full menu with categories" },
              { icon: Star, label: "Review collection built in" },
              { icon: QrCode, label: "Loyalty registration at the table" },
            ].map((f) => (
              <li key={f.label} className="flex items-center gap-2.5 text-sm font-medium text-ink-700">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cream text-brand-600">
                  <f.icon className="h-3.5 w-3.5" />
                </span>
                {f.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}

export function Testimonials() {
  return (
    <Section id="testimonials" className="bg-cream">
      <SectionHeading
        eyebrow="What partners say"
        title="Loved across the local food economy"
        description="Customers, restaurant owners, riders and corporate teams — the whole ecosystem on one platform."
      />
      <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {TESTIMONIALS.map((t) => (
          <figure key={t.author} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
            <Quote className="h-6 w-6 text-brand-200" />
            <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink-700">“{t.quote}”</blockquote>
            <figcaption className="mt-5 border-t border-ink-100 pt-4">
              <p className="text-sm font-bold text-ink-900">{t.author}</p>
              <p className="text-xs text-ink-400">{t.role} · {t.location}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

export function Cities() {
  return (
    <Section id="cities">
      <SectionHeading
        eyebrow="Coverage"
        title="Cities on the Foodailo map"
        description="Foodailo starts in Lalitpur and Kathmandu. Cities, zones and delivery pricing are managed from the admin panel — no developers required."
      />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CITY_BLOCKS.map((c) => (
          <div key={c.name} className="flex items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <div>
              <p className="font-display text-lg font-bold text-ink-900">{c.name}</p>
              <p className="mt-0.5 text-xs text-ink-400">{c.note}</p>
              {c.restaurants > 0 && <p className="mt-1.5 text-xs font-semibold text-brand-700">{c.restaurants} demo restaurants</p>}
            </div>
            <Badge tone={c.restaurants > 0 ? "success" : c.status === "LAUNCHING" ? "warning" : "neutral"}>
              {c.status.replace("_", " ")}
            </Badge>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function FinalCta() {
  return (
    <Section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600/10 via-cream to-transparent" />
      </div>
      <div className="relative mx-auto max-w-4xl rounded-3xl bg-ink-900 px-6 py-14 text-center shadow-2xl sm:px-12">
        <h2 className="h-display text-3xl text-white sm:text-4xl">Ready to Build a Better Food Business?</h2>
        <p className="mx-auto mt-3 max-w-xl text-ink-300">
          Whether you're eating, cooking or delivering — Foodailo gives one platform to every side of the food economy.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button href="/order" size="lg">Order Food</Button>
          <Button href="/register/restaurant" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">Register Restaurant</Button>
          <Button href="/login?role=RIDER" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">Become a Rider</Button>
          <Button href="/login?role=CORPORATE_ADMIN" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">Start Corporate</Button>
        </div>
        <p className="mt-6 text-xs text-ink-400">Start free · No credit card · 14-day pro trial for restaurants</p>
      </div>
    </Section>
  );
}

export { FaqAccordion } from "./faq";