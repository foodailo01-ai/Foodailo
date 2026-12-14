import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { FoodImage } from "@/components/ui/food-image";
import { Bot, Sparkles, Star, Timer, Bike } from "lucide-react";

const OPTIONS = [
  {
    rest: "Foodailo Kitchen",
    dish: "Steamed Chicken Momo (8)",
    emoji: "🥟",
    hue: "#E8590C",
    price: 250,
    time: "28 min",
    rating: 4.8,
    distance: "0.8 km",
  },
  {
    rest: "Kathmandu Momo House",
    dish: "Jhol Momo — Chicken",
    emoji: "🍲",
    hue: "#C73E1D",
    price: 260,
    time: "32 min",
    rating: 4.7,
    distance: "1.6 km",
  },
  {
    rest: "Sankhamul Biryani",
    dish: "Chicken Dum Biryani",
    emoji: "🍚",
    hue: "#8B5CF6",
    price: 400,
    time: "38 min",
    rating: 4.6,
    distance: "0.9 km",
  },
];

export function AiAssistant() {
  return (
    <Section id="ai">
      <div className="mx-auto grid items-center gap-10 lg:grid-cols-2">
        <div>
          <Badge tone="dark" className="mb-4">
            <Bot className="h-3.5 w-3.5" /> Foodailo AI
          </Badge>
          <h2 className="h-display text-3xl leading-tight sm:text-4xl">
            Don't Know What to Eat? <span className="text-gradient">Ask Foodailo.</span>
          </h2>
          <p className="mt-4 max-w-xl text-base text-ink-500 sm:text-lg">
            The Foodailo AI food assistant understands budgets, cravings, groups and location — then recommends meals
            you can trust, with real prices, delivery times, ratings and distance.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[{ k: "Budget", v: "Rs. 400" }, { k: "People", v: "2" }, { k: "Craving", v: "Chicken" }].map((x) => (
              <div key={x.k} className="rounded-xl border border-ink-100 bg-white p-3 text-center shadow-card">
                <p className="text-[11px] text-ink-400">{x.k}</p>
                <p className="mt-0.5 font-semibold text-ink-900">{x.v}</p>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Button href="/order" size="lg">
              <Sparkles className="h-4 w-4" /> Find My Food
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-2xl">
          <div className="flex items-center gap-3 border-b border-ink-100 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink-900">Foodailo AI Food Assistant</p>
              <p className="text-[11px] text-success">● Always on</p>
            </div>
          </div>

          <div className="space-y-3 pt-4">
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-sm text-white">
              “I have Rs. 400 and want chicken food for two people.”
            </div>
            <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-ink-50 px-4 py-2.5 text-sm text-ink-700">
              Here are 3 options near you — all within budget for two.
            </div>
            <div className="space-y-2.5">
              {OPTIONS.map((o) => (
                <div key={o.dish} className="flex items-center gap-3 rounded-2xl border border-ink-100 p-2.5 transition-shadow hover:shadow-soft">
                  <FoodImage hue={o.hue} emoji={o.emoji} className="h-14 w-14 shrink-0 rounded-xl" ratio="aspect-square" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-900">{o.dish}</p>
                    <p className="truncate text-xs text-ink-400">{o.rest}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-ink-500">
                      <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{o.rating}</span>
                      <span className="inline-flex items-center gap-1"><Timer className="h-3 w-3" />{o.time}</span>
                      <span className="inline-flex items-center gap-1"><Bike className="h-3 w-3" />{o.distance}</span>
                    </div>
                  </div>
                  <span className="font-display text-sm font-bold text-ink-900">Rs. {o.price}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}