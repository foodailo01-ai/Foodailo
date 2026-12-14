import type { Metadata } from "next";
import { Section, SectionHeading } from "@/components/site/section";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import {
  Utensils,
  Boxes,
  Users,
  BarChart3,
  Megaphone,
  ShieldCheck,
  Radar,
  Coins,
  QrCode,
  Webhook,
  Lock,
  Zap,
} from "lucide-react";

export const metadata: Metadata = { title: "Features" };

const FEATURES = [
  { icon: Utensils, tag: "MARKETPLACE", title: "Restaurant discovery", desc: "Browse restaurants, search food, filter by cuisine, city and category. Real delivery times, ratings and verified badges." },
  { icon: Boxes, tag: "SAAS", title: "Inventory & food costing", desc: "Track ingredients, wastage and purchases. See portion cost, food cost % and gross margin per recipe." },
  { icon: Users, tag: "SAAS", title: "Customer CRM", desc: "New vs repeat, lifetime value, order frequency and reviews per customer — segmented and exportable." },
  { icon: BarChart3, tag: "ANALYTICS", title: "Sales & delivery analytics", desc: "Revenue trend, hourly heatmap, top & slow products, retention curve, rider and city performance." },
  { icon: Megaphone, tag: "MARKETING", title: "Coupons, flash sales & push", desc: "Percentage, fixed, free delivery, restaurant-specific, minimum-order coupons — all admin-configurable." },
  { icon: Coins, tag: "LOYALTY", title: "Points, levels & wallet", desc: "Configurable loyalty tiers, redemption menu, cashback and OTP/PIN wallet security." },
  { icon: Radar, tag: "DELIVERY", title: "Rider assignment & tracking", desc: "Distance, workload, availability and zone-based automatic assignment. Live delivery tracking status." },
  { icon: QrCode, tag: "QR", title: "QR table ordering", desc: "Table, takeaway, pickup and digital menu — scan a QR, browse menu, place an order, review and join loyalty." },
  { icon: Webhook, tag: "API", title: "API-first architecture", desc: "REST endpoints, consistent error handling and RBAC. Same API powers web, restaurant app, rider app and mobile apps." },
  { icon: Lock, tag: "SECURITY", title: "Multi-tenant isolation", desc: "Restaurant A never sees Restaurant B data. Role-based and permission-based access, audit logs, session management." },
  { icon: Zap, tag: "REALTIME", title: "WebSocket-ready", desc: "Instant order notifications, live delivery updates and dashboard changes — architecture designed for realtime." },
  { icon: ShieldCheck, tag: "ADMIN", title: "Full SaaS admin console", desc: "Restaurants, riders, orders, payments, payouts, commissions, coupons, CMS, verification, analytics, audit and settings." },
];

export default function FeaturesPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="dark" className="mb-4">Platform features</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Everything in one food ecosystem</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            A marketplace, a restaurant operating system, a delivery network, a loyalty platform, a corporate food tool and a
            full admin — all on one architecture.
          </p>
        </div>
      </section>
      <Section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-ink-100 bg-white p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-soft">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  <f.icon className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-bold uppercase text-ink-500">{f.tag}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-ink-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </Section>
      <section className="bg-cream pb-16 sm:pb-24">
        <div className="container-x">
          <div className="mx-auto max-w-3xl rounded-3xl bg-ink-900 p-8 text-center sm:p-12">
            <h2 className="h-display text-3xl text-white sm:text-4xl">Ready to see it in action?</h2>
            <p className="mx-auto mt-3 max-w-xl text-ink-300">
              Every button on this site leads somewhere real. Login, order food, explore a dashboard or register your
              restaurant.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button href="/order" size="lg">Try the marketplace</Button>
              <Button href="/login?role=FOODAILO_ADMIN" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">Open Admin Dashboard</Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}