import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Bell, Bike, MapPin, Receipt, Wallet, Star, ArrowRight, Sparkles } from "lucide-react";

function FloatingCard({ className, icon, title, value, label }: { className?: string; icon: React.ReactNode; title: string; value: string; label: string }) {
  return (
    <div className={`absolute z-10 w-44 rounded-2xl border border-ink-100/80 bg-white/95 p-3.5 shadow-xl backdrop-blur animate-fade-up ${className ?? ""}`}>
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
        <p className="text-xs font-semibold text-ink-700">{title}</p>
      </div>
      <p className="mt-2 font-display text-lg font-bold text-ink-900">{value}</p>
      <p className="text-[11px] text-ink-500">{label}</p>
    </div>
  );
}

function CoordinatorCard({ className, title, items }: { className?: string; title: string; items: { label: string; value: string; done?: boolean }[] }) {
  return (
    <div className={`rounded-2xl border border-ink-100/80 bg-white/95 p-4 shadow-xl backdrop-blur ${className ?? ""}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-900">{title}</p>
        <Badge tone="success">LIVE</Badge>
      </div>
      <div className="mt-3 space-y-2.5">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-2.5">
            <span className={`h-2 w-2 rounded-full ${it.done === false ? "bg-ink-200" : "bg-brand-500"}`} />
            <span className="flex-1 text-xs text-ink-500">{it.label}</span>
            <span className="text-xs font-semibold text-ink-900">{it.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-cream">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 right-[-10%] h-[480px] w-[480px] rounded-full bg-brand-200/40 blur-3xl" />
        <div className="absolute bottom-[-20%] left-[-5%] h-[420px] w-[420px] rounded-full bg-brand-100/60 blur-3xl" />
      </div>

      <div className="container-x relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-24">
        <div className="animate-fade-up">
          <Badge tone="brand" className="mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            The food ecosystem for Nepal
          </Badge>
          <h1 className="h-display text-4xl leading-[1.08] sm:text-5xl lg:text-[3.6rem]">
            More Than
            <br />
            <span className="text-gradient">Food Delivery.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-500 sm:text-lg">
            Foodailo connects customers, restaurants, cloud kitchens and delivery partners through one intelligent food
            ecosystem.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button href="/order" size="lg">
              Order Food
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button href="/restaurants" size="lg" variant="outline">
              Grow Your Restaurant
            </Button>
          </div>
          <div className="mt-4">
            <Button href="/partner" size="sm" variant="ghost" className="px-2 text-brand-800">
              Become a Foodailo Partner →
            </Button>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> Marketplace
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Bike className="h-3.5 w-3.5 text-brand-600" /> Delivery network
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Receipt className="h-3.5 w-3.5 text-brand-600" /> Restaurant SaaS
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-brand-600" /> Corporate food
            </span>
          </div>
        </div>

        {/* Ecosystem visual */}
        <div className="relative mx-auto hidden w-full max-w-lg lg:block">
          <div className="relative rounded-3xl border border-ink-100 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-brand-600" />
                <div>
                  <p className="text-sm font-bold text-ink-900">Foodailo Ecosystem</p>
                  <p className="text-[11px] text-ink-500">Order in progress · Live demo</p>
                </div>
              </div>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
              </span>
            </div>

            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <div className="rounded-xl bg-cream p-3 text-center">
                <p className="text-2xl">👤</p>
                <p className="mt-1 text-xs font-semibold text-ink-800">Customer</p>
                <p className="text-[10px] text-ink-400">Sankhamul</p>
              </div>
              <ArrowRight className="h-4 w-4 text-brand-500" />
              <div className="rounded-xl bg-cream p-3 text-center">
                <p className="text-2xl">🍽️</p>
                <p className="mt-1 text-xs font-semibold text-ink-800">Restaurant</p>
                <p className="text-[10px] text-ink-400">Foodailo Kitchen</p>
              </div>
              <ArrowRight className="h-4 w-4 rotate-180 text-brand-500" />
              <div className="rounded-xl bg-cream p-3 text-center">
                <p className="text-2xl">👨‍🍳</p>
                <p className="mt-1 text-xs font-semibold text-ink-800">Kitchen</p>
                <p className="text-[10px] text-ink-400">Preparing</p>
              </div>
              <ArrowRight className="h-4 w-4 text-brand-500" />
              <div className="rounded-xl bg-cream p-3 text-center">
                <p className="text-2xl">🛵</p>
                <p className="mt-1 text-xs font-semibold text-ink-800">Rider</p>
                <p className="text-[10px] text-ink-400">On the way</p>
              </div>
              <ArrowRight className="h-4 w-4 text-brand-500" />
              <div className="rounded-xl bg-green-50 p-3 text-center">
                <p className="text-2xl">✅</p>
                <p className="mt-1 text-xs font-semibold text-success">Delivered</p>
                <p className="text-[10px] text-ink-400">+24 points</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-ink-900 px-4 py-3 text-white">
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-brand-400" />
                <div>
                  <p className="text-xs font-semibold">Steamed Chicken Momo ×3</p>
                  <p className="text-[10px] text-ink-400">Kathmandu Momo House · 12 min</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-brand-400">Rs. 660</p>
              </div>
            </div>

            <CoordinatorCard className="absolute -bottom-8 -right-3 w-52" title="Restaurant Sales" items={[{ label: "Today", value: "Rs. 48,200" }, { label: "Orders", value: "62" }, { label: "Food cost", value: "31%" }]} />
            <FloatingCard className="-top-6 -right-4" icon={<Bell className="h-4 w-4" />} title="New Order" value="ORD-1182" label="Kathmandu Momo House · just now" />
            <FloatingCard className="-left-4 top-24" icon={<Receipt className="h-4 w-4" />} title="Delivery Tracking" value="12 min" label="Rider Suresh · ON THE WAY" />
            <FloatingCard className="-right-2 bottom-16" icon={<Wallet className="h-4 w-4" />} title="Rider Earnings" value="Rs. 1,240" label="Today · 7 deliveries" />
            <FloatingCard className="-left-6 bottom-10" icon={<Star className="h-4 w-4" />} title="Loyalty" value="Gold" label="2,460 points · next: Premium" />
          </div>
        </div>
      </div>

      {/* Mobile food strip */}
      <div className="container-x pb-12 lg:hidden">
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
          {["🍛 Dal Bhat Set", "🥟 Chicken Momo", "🍔 Smash Burger", "🍚 Egg Biryani", "☕ Flat White"].map((f) => (
            <span key={f} className="rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-medium text-ink-700 whitespace-nowrap">
              {f}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}