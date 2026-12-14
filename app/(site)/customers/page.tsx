import type { Metadata } from "next";
import { CustomerPlatform } from "@/components/home/customer";
import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Wallet, Coins, Smartphone, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "For Customers" };

const CARDS = [
  {
    icon: Wallet,
    tone: "bg-success/10 text-success",
    title: "Foodailo Wallet",
    items: ["Add money instantly", "Refunds, cashback & promo credit", "Full transaction history", "OTP + PIN verification"],
    dot: "text-success",
  },
  {
    icon: Coins,
    tone: "bg-brand-50 text-brand-600",
    title: "Foodailo Points",
    items: ["Earn points on eligible orders", "Redeem for food, delivery, drinks", "Level up: Member → Gold → Premium", "Benefits configured by admin"],
    dot: "text-brand-600",
  },
  {
    icon: Smartphone,
    tone: "bg-sky-50 text-sky-600",
    title: "Apps, on the way",
    items: ["Same backend as the web", "Push order notifications", "Live rider tracking map", "iOS & Android-ready architecture"],
    dot: "text-sky-600",
  },
];

export default function CustomersPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">For Customers</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Your Food. Your Way.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Discover, order, track and earn — a complete customer experience that keeps your favourite local food close.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button href="/order" size="lg">Start Ordering</Button>
            <Button href="/login?role=CUSTOMER" size="lg" variant="outline">Demo Customer Login</Button>
          </div>
        </div>
      </section>

      <CustomerPlatform />

      <Section id="rewards">
        <SectionHeading
          eyebrow="Rewards & wallet"
          title="Your money and points, always in sight"
          description="The Foodailo Wallet and Foodailo Points work together — OTP-verified transactions, transparent history, cashback and refunds."
        />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {CARDS.map((c) => (
            <div key={c.title} className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
              <span className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${c.tone}`}>
                <c.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-semibold text-ink-900">{c.title}</h3>
              <ul className="mt-3 space-y-1.5 text-sm text-ink-500">
                {c.items.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <ShieldCheck className={`mt-0.5 h-4 w-4 shrink-0 ${c.dot}`} />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}