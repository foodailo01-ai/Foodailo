import { getStore } from "@/lib/mock";
import { Section, SectionHeading } from "@/components/site/section";
import { Badge } from "@/components/ui/misc";
import { Gift, Coins, Repeat, QrCode } from "lucide-react";

export function Loyalty() {
  const store = getStore();
  const levels = store.loyaltyLevels;

  return (
    <Section id="loyalty" className="bg-cream">
      <SectionHeading
        eyebrow="Foodailo Loyalty"
        title="Every Order Can Give You Something Back."
        description="Earn Foodailo Points on eligible purchases, redeem them for food and delivery perks, and climb loyalty levels configured by the Foodailo admin."
      />

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Coins className="h-5 w-5" />
          </span>
          <h3 className="font-display text-lg font-semibold text-ink-900">Foodailo Points</h3>
          <p className="mt-2 text-sm text-ink-500">
            Earn points from eligible purchases automatically. Current demo rate: 1 point per Rs. 100 spent.
          </p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Gift className="h-5 w-5" />
          </span>
          <h3 className="font-display text-lg font-semibold text-ink-900">Rewards</h3>
          <p className="mt-2 text-sm text-ink-500">
            Redeem points for <strong>food, delivery, coupons, drinks and combo upgrades</strong> right in the customer
            app.
          </p>
        </div>
        <div className="rounded-2xl border border-ink-100 bg-white p-6 shadow-card">
          <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Repeat className="h-5 w-5" />
          </span>
          <h3 className="font-display text-lg font-semibold text-ink-900">Loyalty Level</h3>
          <p className="mt-2 text-sm text-ink-500">
            Level thresholds and benefits are fully configurable from the admin panel — the list below is demo data.
          </p>
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
        <div className="grid grid-cols-[1.2fr_1fr_1fr_1.6fr] gap-4 border-b border-ink-100 px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-400 max-sm:grid-cols-2">
          <span>Level</span>
          <span>From points</span>
          <span className="hidden sm:block">Benefit</span>
          <span className="hidden sm:block">Admin</span>
        </div>
        {levels.map((l) => (
          <div key={l.id} className="grid grid-cols-[1.2fr_1fr_1fr_1.6fr] items-center gap-4 border-b border-ink-50 px-5 py-3.5 text-sm last:border-0 max-sm:grid-cols-2">
            <span className="flex items-center gap-2.5 font-semibold text-ink-900" style={{ color: l.color }}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
              {l.name}
            </span>
            <span className="font-mono text-ink-700">{l.minPoints.toLocaleString("en-IN")}+</span>
            <span className="text-ink-500 sm:block">{l.benefit}</span>
            <span className="text-xs text-ink-400 sm:block">Requirements & benefits editable in Admin → Loyalty</span>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-10 flex max-w-xl items-center gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
          <QrCode className="h-6 w-6" />
        </span>
        <p className="text-sm text-ink-700">
          <strong className="text-ink-900">Foodailo Wallet</strong> — add money, collect refunds and cashback, spend
          promotional credit, and verify every transaction with OTP + PIN. Full transaction history in your wallet.
        </p>
      </div>
    </Section>
  );
}