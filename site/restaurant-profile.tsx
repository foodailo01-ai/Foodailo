"use client";

import * as React from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { Badge, RatingStars, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { FoodImage } from "@/components/ui/food-image";
import { cn, formatNepaliRupees } from "@/lib/utils";
import { MapPin, Clock, Banknote, BadgeCheck, Timer, ChevronRight, Store, QrCode, Star, Flame, Tag } from "lucide-react";

type ReviewReply = { text: string; at: string } | null;

type DigitalMenu = {
  profile: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    cuisine: string;
    city: string;
    area: string;
    rating: number;
    reviewCount: number;
    deliveryTimeMin: number;
    deliveryFee: number;
    minOrder: number;
    priceLevel: 1 | 2 | 3;
    openingHours: { day: string; open: string; close: string; closed: boolean }[];
    imageHue: string;
    coverHue: string;
    verified: boolean;
    status: string;
    branches: { id: string; name: string; address: string }[];
  };
  menu: {
    categories: { id: string; name: string; description: string | null }[];
    items: {
      id: string;
      categoryId: string;
      name: string;
      description: string;
      basePrice: number;
      mrp: number;
      emoji: string;
      imageHue: string;
      tags: string[];
      isVeg: boolean;
      available: boolean;
      soldCount: number;
      popularity: number;
      prepMinutes: number;
    }[];
  };
  reviews: {
    id: string;
    customerName: string;
    foodRating: number;
    restaurantRating: number;
    deliveryRating: number;
    comment: string;
    at: string;
    reply: ReviewReply;
  }[];
  offers: {
    id: string;
    code: string;
    title: string;
    type: string;
    value: number;
    maxDiscount: number | null;
    minOrder: number;
    endAt: string;
  }[];
};

const PRICE_LABEL: Record<1 | 2 | 3, string> = {
  1: "Budget · under Rs 500",
  2: "Moderate · Rs 500–1,500",
  3: "Premium · over Rs 1,500",
};

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function RestaurantPublicProfile({ slug }: { slug: string }) {
  const [data, setData] = React.useState<DigitalMenu | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let alive = true;
    apiFetch<DigitalMenu>(`public/restaurant?slug=${encodeURIComponent(slug)}`)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container-x py-10">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="mt-6 h-8 w-64" />
        <Skeleton className="mt-2 h-4 w-96 max-w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container-x py-24 text-center">
        <p className="text-ink-400">Restaurant not found.</p>
      </div>
    );
  }

  const { profile: p, menu, reviews, offers } = data;
  const today = WEEK[new Date().getDay()];
  const openRow = p.openingHours.find((h) => h.day === today);
  const grouped = menu.categories
    .map((c) => ({ ...c, items: menu.items.filter((i) => i.categoryId === c.id) }))
    .filter((c) => c.items.length > 0);

  return (
    <div className="pb-16">
      {/* Cover */}
      <div
        className="relative h-40 sm:h-56"
        style={{ background: `linear-gradient(120deg, ${p.coverHue} 0%, ${p.imageHue} 100%)` }}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{ backgroundImage: "radial-gradient(circle at 85% 20%, rgba(255,255,255,0.9), transparent 45%), radial-gradient(circle at 15% 100%, rgba(255,255,255,0.35), transparent 40%)" }}
        />
      </div>

      {/* Logo + identity */}
      <div className="container-x">
        <div className="relative -mt-14 flex flex-wrap items-end gap-4 px-1 sm:-mt-16">
          <div
            className="flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-4 border-white font-display text-4xl font-black text-white shadow-lg sm:h-32 sm:w-32"
            style={{ background: p.imageHue }}
          >
            {initials(p.name)}
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">{p.name}</h1>
              {p.verified ? (
                <Badge tone="success" outline><BadgeCheck className="mr-1 inline h-3.5 w-3.5" />Verified</Badge>
              ) : null}
              {p.status !== "APPROVED" && <Badge tone="warning">Currently offline</Badge>}
            </div>
            <p className="mt-1 text-sm text-ink-500">{p.tagline}</p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-600">
              <span className="flex items-center gap-1.5">
                <RatingStars value={p.rating} />
                <b className="text-ink-900">{p.rating}</b>
                <span className="text-xs text-ink-400">({p.reviewCount} reviews)</span>
              </span>
              <span className="flex items-center gap-1 opacity-40">•</span>
              <span className="flex items-center gap-1.5"><Timer className="h-4 w-4 text-brand-600" />{p.deliveryTimeMin} min</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand-600" />{p.area}, {p.city}</span>
              <span className="flex items-center gap-1.5"><Banknote className="h-4 w-4 text-brand-600" />{PRICE_LABEL[p.priceLevel]}</span>
            </div>
          </div>
          <div className="flex gap-2 pb-1">
            <Button href={`/qr?restaurantId=${p.id}`} variant="outline"><QrCode className="h-4 w-4" /> QR order</Button>
            <Button href={`/order?restaurantId=${p.id}`} size="lg">Order now</Button>
          </div>
        </div>

        {/* Offers strip */}
        {offers.length > 0 && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <div key={o.id} className="flex items-center gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white"><Tag className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-brand-900">{offerTitle(o)}</p>
                  <p className="text-xs text-brand-800">
                    code <code className="rounded bg-white px-1 font-mono font-bold">{o.code}</code>
                    {o.minOrder > 0 && ` · min ${formatNepaliRupees(o.minOrder)}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Category rail */}
      <div className="sticky top-16 z-20 mt-8 border-y border-ink-100 bg-white/90 py-3 backdrop-blur">
        <div className="container-x flex items-center gap-2 overflow-x-auto">
          {grouped.map((c) => (
            <a
              key={c.id}
              href={`#cat-${c.id}`}
              className="shrink-0 rounded-full border border-ink-200 px-4 py-1.5 text-sm font-semibold text-ink-700 transition hover:border-brand-400 hover:text-brand-700"
            >
              {c.name} <span className="text-xs text-ink-400">{c.items.length}</span>
            </a>
          ))}
          <a href="#reviews" className="shrink-0 px-2 text-sm font-semibold text-ink-500 hover:text-ink-700">Reviews</a>
        </div>
      </div>

      <div className="container-x mt-8 grid gap-8 lg:grid-cols-3">
        {/* Menu */}
        <div className="space-y-10 lg:col-span-2">
          {grouped.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-ink-200 py-16 text-center text-sm text-ink-400">
              Menu not published yet. Check back soon.
            </div>
          ) : (
            grouped.map((c) => (
              <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-32">
                <div className="mb-4 flex items-baseline gap-3">
                  <h2 className="font-display text-xl font-bold text-ink-900">{c.name}</h2>
                  {c.description && <p className="text-sm text-ink-400">{c.description}</p>}
                </div>
                <div className="space-y-3">
                  {c.items.map((it) => (
                    <MenuItemCard key={it.id} item={it} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <section className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900"><Clock className="h-5 w-5 text-brand-600" />Opening hours</h2>
            <ul className="mt-4 space-y-1.5 text-sm">
              {p.openingHours.map((h) => {
                const isToday = h.day === today;
                return (
                  <li
                    key={h.day}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2",
                      isToday ? "bg-brand-50 font-semibold text-brand-900 ring-1 ring-brand-200" : "text-ink-600",
                    )}
                  >
                    <span>{h.day}{isToday && <span className="ml-1.5 text-[10px] font-bold uppercase text-brand-600">Today</span>}</span>
                    <span className={h.closed ? "font-semibold text-danger" : "font-medium"}>
                      {h.closed ? "Closed" : `${h.open} – ${h.close}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-3xl bg-ink-900 p-6 text-white shadow-card">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10"><QrCode className="h-6 w-6 text-brand-300" /></span>
              <div>
                <p className="font-display font-bold">Order from your table</p>
                <p className="text-xs text-white/50">Scan, order, pay — no app needed</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-white/60">
              {openRow && !openRow.closed
                ? `Open today ${openRow.open} – ${openRow.close}. Order ahead and it hits the kitchen immediately.`
                : "Currently closed — order ahead for when we reopen."}
            </p>
            <Button href={`/qr?restaurantId=${p.id}`} className="mt-4 w-full" variant="secondary"><QrCode className="h-4 w-4" /> Start QR ordering</Button>
          </section>

          {p.branches.length > 1 && (
            <section className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card">
              <h2 className="font-display text-lg font-bold text-ink-900">Branches</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {p.branches.map((b) => (
                  <li key={b.id} className="flex items-start gap-2 text-ink-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    <span>{b.name}<span className="block text-xs text-ink-400">{b.address}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {/* Reviews */}
      <section id="reviews" className="container-x mt-12 scroll-mt-32">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold text-ink-900">Reviews</h2>
          <span className="flex items-center gap-1.5 text-sm text-ink-500">
            <RatingStars value={p.rating} />
            <b className="text-ink-900">{p.rating}</b>
            <span className="text-xs text-ink-400">({reviews.length} published)</span>
          </span>
        </div>
        {reviews.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-ink-200 py-12 text-center text-sm text-ink-400">No published reviews yet.</p>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-3xl border border-ink-100 bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-sm font-black text-brand-800">
                      {(r.customerName || "G").slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink-900">{r.customerName}</p>
                      <p className="text-xs text-ink-400">{new Date(r.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <b className="text-sm text-ink-900">{r.foodRating}</b>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-600">{r.comment}</p>
                {r.reply && (
                  <div className="mt-3 rounded-2xl bg-cream px-4 py-3 text-sm">
                    <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Response from {p.name}</p>
                    <p className="mt-1 text-ink-600">{r.reply.text}</p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MenuItemCard({ item }: { item: DigitalMenu["menu"]["items"][number] }) {
  const discounted = item.mrp > item.basePrice;
  const hot = item.popularity >= 90;
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-3 shadow-card transition-shadow hover:shadow-soft">
      <FoodImage hue={item.imageHue} emoji={item.emoji} className="h-20 w-20 shrink-0 rounded-xl" ratio="aspect-square" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={cn("mt-0.5 inline-block h-3.5 w-3.5 shrink-0 rounded-[4px] border", item.isVeg ? "border-green-600" : "border-red-500")}>
            <span className={cn("mx-auto mt-[3px] block h-1.5 w-1.5 rounded-full", item.isVeg ? "bg-green-600" : "bg-red-500")} />
          </span>
          <p className="truncate text-sm font-bold text-ink-900">{item.name}</p>
          {hot && (
            <span className="flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-600">
              <Flame className="h-3 w-3" /> {item.soldCount > 200 ? "Bestseller" : "Popular"}
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-ink-400">{item.description}</p>
        <div className="mt-1.5 flex items-center gap-2">
          {discounted ? (
            <>
              <span className="text-sm font-black text-ink-900">{formatNepaliRupees(item.basePrice)}</span>
              <span className="text-xs text-ink-400 line-through">{formatNepaliRupees(item.mrp)}</span>
              <span className="rounded bg-green-50 px-1.5 py-0.5 text-[10px] font-bold text-green-700">
                {Math.round(((item.mrp - item.basePrice) / item.mrp) * 100)}% off
              </span>
            </>
          ) : (
            <span className="text-sm font-black text-ink-900">{formatNepaliRupees(item.basePrice)}</span>
          )}
          <span className="text-xs text-ink-400">· {item.prepMinutes} min</span>
          {item.soldCount > 0 && <span className="text-xs text-ink-400">· {item.soldCount}+ sold</span>}
        </div>
      </div>
      {!item.available && <Badge tone="warning">Sold out</Badge>}
    </div>
  );
}

function offerTitle(o: { type: string; value: number; maxDiscount: number | null; title: string }) {
  switch (o.type) {
    case "PERCENT":
      return `${o.value}% OFF${o.maxDiscount ? ` up to ${formatNepaliRupees(o.maxDiscount)}` : ""} · ${o.title}`;
    case "FIXED":
      return `${formatNepaliRupees(o.value)} OFF · ${o.title}`;
    case "FREE_DELIVERY":
      return `Free delivery · ${o.title}`;
    case "FIRST_ORDER":
      return `First order · ${o.title}`;
    default:
      return o.title;
  }
}