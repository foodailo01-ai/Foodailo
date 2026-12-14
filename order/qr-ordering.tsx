"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { FoodImage } from "@/components/ui/food-image";
import { Input, Textarea, Field, Select } from "@/components/ui/forms";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { Star, Bike, MapPin, ShoppingBag, Plus, Minus, X, CheckCircle2, QrCode, UtensilsCrossed, Store, Phone, Package, Share2 } from "lucide-react";
import { formatNepaliRupees } from "@/lib/utils";
import { quoteOrder } from "@/lib/pricing";

interface Rest {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  cuisine: string;
  city: string;
  area: string;
  rating: number;
  reviewCount: number;
  deliveryTimeMin: number;
  deliveryFee: number;
  minOrder: number;
  verified: boolean;
  imageHue: string;
}

interface MenuItemFe {
  id: string;
  restaurantId: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  basePrice: number;
  mrp: number;
  imageHue: string;
  emoji: string;
  tags: string[];
  available: boolean;
  prepMinutes: number;
  popularity: number;
}

interface CartLine {
  itemId: string;
  name: string;
  emoji: string;
  hue: string;
  qty: number;
  unitPrice: number;
}

type QrMode = "table" | "counter" | "takeaway" | "packaging" | "social";

const MODE_META: Record<QrMode, { label: string; badge: string; orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY"; hasTable: boolean; needsAddress: boolean; hint: string }> = {
  table: { label: "Dine-in", badge: "Table", orderType: "DINE_IN", hasTable: true, needsAddress: false, hint: "Dine-in at your table — pay the staff or via Foodailo Wallet when it arrives." },
  counter: { label: "Counter", badge: "Counter pickup", orderType: "TAKEAWAY", hasTable: false, needsAddress: false, hint: "Order and collect at the counter — skip the queue, pay at pickup." },
  takeaway: { label: "Takeaway", badge: "Takeaway pickup", orderType: "TAKEAWAY", hasTable: false, needsAddress: false, hint: "Order ahead and collect in the takeaway queue — no waiting at the till." },
  packaging: { label: "Packaged order", badge: "Delivery", orderType: "DELIVERY", hasTable: false, needsAddress: true, hint: "Scan from the bag or box to reorder — delivered to the address you enter." },
  social: { label: "Order", badge: "Delivery", orderType: "DELIVERY", hasTable: false, needsAddress: true, hint: "Found this restaurant on social — enter an address for delivery." },
};

export function QrOrdering() {
  const search = useSearchParams();
  const rid = search.get("restaurantId");
  const table = Number(search.get("table")) || 1;
  const modeParam = search.get("mode");
  const mode: QrMode = modeParam === "counter" || modeParam === "takeaway" || modeParam === "packaging" || modeParam === "social" ? modeParam : "table";
  const meta = MODE_META[mode];

  const { push } = useToast();
  const [restaurant, setRestaurant] = React.useState<Rest | null>(null);
  const [menu, setMenu] = React.useState<MenuItemFe[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = React.useState(false);
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [placing, setPlacing] = React.useState(false);
  const [placed, setPlaced] = React.useState<{ id: string; total: number } | null>(null);
  const placedAddress = React.useRef("");

  React.useEffect(() => {
    let alive = true;
    if (!rid) {
      setLoading(false);
      return;
    }
    apiFetch<{ restaurants: Rest[]; featured: MenuItemFe[] }>(`market?restaurantId=${rid}`)
      .then((d) => {
        if (!alive) return;
        setRestaurant(d.restaurants.find((r) => r.id === rid) ?? null);
        setMenu(d.featured ?? []);
        setLoading(false);
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [rid]);

  const add = (m: MenuItemFe) => {
    setCart((c) => {
      const ex = c.find((l) => l.itemId === m.id);
      if (ex) return c.map((l) => (l.itemId === m.id ? { ...l, qty: l.qty + 1 } : l));
      return [...c, { itemId: m.id, name: m.name, emoji: m.emoji, hue: m.imageHue, qty: 1, unitPrice: m.basePrice }];
    });
  };

  const setQty = (itemId: string, delta: number) => {
    setCart((c) =>
      c.map((l) => (l.itemId === itemId ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0),
    );
  };

  const clearCart = () => {
    setCart([]);
    setCartOpen(false);
  };

  const subtotal = cart.reduce((a, l) => a + l.qty * l.unitPrice, 0);
  // Same pricing module as the marketplace and the API — no second copy of the rules.
  const price = quoteOrder({
    itemSubtotal: subtotal,
    orderType: meta.orderType === "DELIVERY" ? "DELIVERY" : "TAKEAWAY",
    restaurantDeliveryFee: restaurant?.deliveryFee ?? 0,
    restaurantId: restaurant?.id ?? null,
    zone: null,
  });
  const serviceFee = price.serviceFee;
  const tax = price.tax;
  const deliveryFee = price.deliveryFee;
  const total = price.total;

  const channelLabel = meta.hasTable ? `Table ${table}` : meta.badge;

  const checkoutForm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "");
    const phone = String(fd.get("phone") || "");
    const address = String(fd.get("address") || "");
    const note = String(fd.get("note") || "");
    const pay = String(fd.get("pay") || "Cash on Delivery");
    if (!name || !phone || !restaurant || cart.length === 0) {
      push("Name and phone are required.", "error");
      return;
    }
    if (subtotal < restaurant.minOrder) {
      push(`This restaurant has a ${formatNepaliRupees(restaurant.minOrder)} minimum order.`, "error");
      return;
    }
    if (meta.needsAddress && !address.trim()) {
      push("A delivery address is required for this QR channel.", "error");
      return;
    }
    setPlacing(true);
    try {
      const res = await apiFetch<{ order: { id: string }; total: number }>("orders", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: restaurant.id,
          customerName: name,
          customerPhone: phone,
          customerId: "u_cust1",
          orderType: meta.orderType,
          ...(meta.hasTable ? { tableNo: Number(fd.get("table") || table) } : {}),
          ...(meta.needsAddress ? { address } : {}),
          note,
          items: cart.map((l) => ({ name: l.name, qty: l.qty, unitPrice: l.unitPrice })),
          ...(pay === "Foodailo Wallet" ? { payWithWallet: true } : {}),
        }),
      });
      placedAddress.current = meta.needsAddress ? address : "";
      setPlaced({ id: res.order.id, total: res.total });
      setCartOpen(false);
      setCheckoutOpen(false);
      setCart([]);
      push(`${pay === "Foodailo Wallet" ? "Paid with wallet · " : ""}${meta.label} order ${res.order.id} sent to the kitchen.`);
    } catch (err) {
      push(err instanceof Error ? err.message.replace(/^Error:\s*/, "") : "Could not place order (demo API).", "error");
    } finally {
      setPlacing(false);
    }
  };

  if (!rid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <div className="max-w-sm rounded-3xl border border-ink-100 bg-white p-10 text-center shadow-card">
          <QrCode className="mx-auto h-10 w-10 text-brand-600" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink-900">Scan a restaurant QR code</h1>
          <p className="mt-2 text-sm text-ink-500">
            Open with <code className="font-mono">?restaurantId=&gt;ID&lt;</code> plus <code className="font-mono">table</code> or <code className="font-mono">mode</code> (counter · takeaway · packaging · social).
          </p>
        </div>
      </div>
    );
  }

  if (!loading && !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream">
        <div className="max-w-sm rounded-3xl border border-ink-100 bg-white p-10 text-center shadow-card">
          <UtensilsCrossed className="mx-auto h-10 w-10 text-ink-300" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink-900">Restaurant not found</h1>
          <p className="mt-2 text-sm text-ink-500">The link may be wrong or the restaurant has stopped QR ordering.</p>
        </div>
      </div>
    );
  }

  const cats = Array.from(new Set(menu.map((m) => m.categoryName)));

  return (
    <div className="min-h-screen bg-cream">
      {placed ? (
        <PlacedView placed={placed} channelLabel={channelLabel} restaurant={restaurant} address={placedAddress.current} mode={mode} onMore={() => setPlaced(null)} />
      ) : (
        <>
          {/* Header */}
          <div className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
            <div className="container-x flex h-16 items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-bold text-ink-900">
                  Order <span className="text-gradient">Food</span>
                </span>
                <span className="hidden text-xs text-ink-400 sm:block">QR ordering · {meta.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-10 items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-700">
                  {mode === "table" ? <UtensilsCrossed className="h-3.5 w-3.5" /> : mode === "counter" ? <Store className="h-3.5 w-3.5" /> : mode === "takeaway" ? <Phone className="h-3.5 w-3.5" /> : mode === "packaging" ? <Package className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                  {channelLabel}
                </span>
                <button
                  onClick={() => setCartOpen(true)}
                  className="relative inline-flex h-10 items-center gap-2 rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white hover:bg-ink-800"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Cart
                  {cart.length > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold">
                      {cart.reduce((a, l) => a + l.qty, 0)}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="container-x pb-32 pt-6">
            {mode === "table" && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
                <div>
                  <p className="text-sm font-bold text-brand-900">Ordering with friends at this table?</p>
                  <p className="mt-0.5 text-xs text-brand-800">Use the group self-order flow — everyone picks their own food and pays their own share.</p>
                </div>
                <Button href={`/dinein?restaurantId=${rid}&table=${table}`} size="sm">Order & split together</Button>
              </div>
            )}
            {loading ? (
              <div className="space-y-4">
                <div className="h-40 animate-pulse rounded-2xl bg-ink-100" />
                <div className="grid gap-4 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-24 animate-pulse rounded-2xl bg-ink-100" />
                  ))}
                </div>
              </div>
            ) : restaurant ? (
              <>
                {/* Restaurant banner */}
                <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
                  <div className="relative">
                    <FoodImage hue={restaurant.imageHue} emoji={categoryEmoji(restaurant.cuisine)} label={restaurant.name} className="h-40" ratio="aspect-auto" />
                    <span className="absolute left-4 top-4 rounded-full bg-ink-900/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                      QR ordering · {channelLabel}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-bold text-ink-900">{restaurant.name}</h1>
                      {restaurant.verified && <Badge tone="brand">✓ Verified</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-ink-500">{restaurant.tagline}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
                      <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {restaurant.rating} ({restaurant.reviewCount})</span>
                      <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {restaurant.area}, {restaurant.city}</span>
                      <span className="flex items-center gap-1"><Bike className="h-3.5 w-3.5" /> {meta.orderType === "DELIVERY" ? `Delivery from ${formatNepaliRupees(restaurant.minOrder)}` : `Min order ${formatNepaliRupees(restaurant.minOrder)}`}</span>
                    </div>
                  </div>
                </div>

                {/* Menu */}
                {cats.length === 0 ? (
                  <div className="mt-6 rounded-2xl border border-dashed border-ink-200 py-16 text-center text-sm text-ink-400">
                    Menu not published yet. Ask the staff for help.
                  </div>
                ) : (
                  <div className="mt-6 space-y-8">
                    {cats.map((c) => (
                      <div key={c}>
                        <h2 className="mb-3 font-display text-lg font-bold text-ink-900">{c}</h2>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {menu.filter((m) => m.categoryName === c).map((m) => {
                            const inCart = cart.find((l) => l.itemId === m.id);
                            return (
                              <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 shadow-card transition-shadow hover:shadow-soft">
                                <FoodImage hue={m.imageHue} emoji={m.emoji} className="h-16 w-16 shrink-0 rounded-xl" ratio="aspect-square" />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold text-ink-900">{m.name}</p>
                                  <p className="truncate text-xs text-ink-400">{m.description}</p>
                                  <div className="mt-1.5 flex items-center justify-between">
                                    <span className="text-sm font-bold text-ink-900">{formatNepaliRupees(m.basePrice)}</span>
                                    <div className="flex items-center gap-1.5">
                                      {inCart ? (
                                        <div className="flex items-center gap-1.5">
                                          <button onClick={() => setQty(m.id, -1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600 hover:bg-ink-200"><Minus className="h-3.5 w-3.5" /></button>
                                          <span className="w-5 text-center text-sm font-bold">{inCart.qty}</span>
                                          <button onClick={() => setQty(m.id, 1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-3.5 w-3.5" /></button>
                                        </div>
                                      ) : (
                                        <button onClick={() => add(m)} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700">ADD +</button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Sticky cart bar */}
          {cart.length > 0 && (
            <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
              <button
                onClick={() => setCartOpen(true)}
                className="mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-full bg-ink-900 px-5 py-3.5 font-semibold text-white shadow-2xl hover:bg-ink-800"
              >
                <span className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-brand-400" />
                  {cart.reduce((a, l) => a + l.qty, 0)} items
                </span>
                <span className="rounded-full bg-brand-600 px-3 py-1 text-xs">View cart · {formatNepaliRupees(total)}</span>
              </button>
            </div>
          )}

          {/* Cart drawer */}
          {cartOpen && (
            <div className="fixed inset-0 z-40 flex justify-end">
              <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
              <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
                  <h3 className="font-display text-lg font-bold text-ink-900">Your cart · {meta.label}</h3>
                  <button onClick={() => setCartOpen(false)} className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100"><X className="h-5 w-5" /></button>
                </div>
                {cart.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                    <ShoppingBag className="h-10 w-10 text-ink-200" />
                    <p className="text-sm text-ink-400">Cart is empty. Pick something delicious.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                      {cart.map((l) => (
                        <div key={l.itemId} className="flex items-center gap-3 rounded-xl border border-ink-100 p-2.5">
                          <FoodImage hue={l.hue} emoji={l.emoji} className="h-12 w-12 shrink-0 rounded-lg" ratio="aspect-square" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink-900">{l.name}</p>
                            <p className="text-xs text-ink-400">{l.qty} × {formatNepaliRupees(l.unitPrice)}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => setQty(l.itemId, -1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600 hover:bg-ink-200"><Minus className="h-3.5 w-3.5" /></button>
                            <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                            <button onClick={() => setQty(l.itemId, 1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-ink-100 px-5 py-4">
                      <div className="space-y-1.5 text-sm">
                        <div className="flex justify-between text-ink-500"><span>Subtotal</span><span>{formatNepaliRupees(subtotal)}</span></div>
                        <div className="flex justify-between text-ink-500"><span>Service fee</span><span>{formatNepaliRupees(serviceFee)}</span></div>
                        <div className="flex justify-between text-ink-500"><span>GST (5%)</span><span>{formatNepaliRupees(tax)}</span></div>
                        {deliveryFee > 0 && <div className="flex justify-between text-ink-500"><span>Delivery fee</span><span>{formatNepaliRupees(deliveryFee)}</span></div>}
                        <div className="flex justify-between pt-1 text-base font-bold text-ink-900"><span>Total</span><span>{formatNepaliRupees(total)}</span></div>
                        <p className="rounded-lg bg-brand-50 px-2 py-1.5 text-xs text-brand-700">{meta.hint}</p>
                      </div>
                      <Button className="mt-4 w-full" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Checkout · {formatNepaliRupees(total)}</Button>
                      <button onClick={clearCart} className="mt-2 w-full text-center text-xs font-semibold text-ink-400 hover:text-danger">Clear cart</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Checkout */}
          <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title={`Order · ${channelLabel}`} size="sm">
            <form onSubmit={checkoutForm} className="space-y-4">
              <Field label="Full name">
                <Input name="name" placeholder="Your name" />
              </Field>
              <Field label="Phone">
                <Input name="phone" placeholder="+977 98…" />
              </Field>
              {meta.hasTable && (
                <Field label="Table">
                  <Select name="table" defaultValue={String(table)}>
                    {Array.from({ length: 20 }).map((_, i) => (
                      <option key={i + 1}>{i + 1}</option>
                    ))}
                  </Select>
                </Field>
              )}
              {meta.needsAddress && (
                <Field label="Delivery address">
                  <Textarea name="address" rows={2} placeholder="House, street, landmark" />
                </Field>
              )}
              <Field label="Customise / note for the kitchen">
                <Textarea name="note" rows={2} placeholder="Less spicy, no onion…" />
              </Field>
              <Field label="Payment method">
                <Select name="pay" defaultValue="Cash on Delivery">
                  <option>Cash on Delivery</option>
                  <option>Foodailo Wallet</option>
                </Select>
              </Field>
              <p className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-500">
                Order created via <code className="font-mono">POST /api/orders</code> with <code className="font-mono">orderType: {meta.orderType}</code>
                {meta.hasTable ? ` and table ${table}` : ""}. It appears instantly in the restaurant dashboard kitchen.
              </p>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setCheckoutOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={placing}>{placing ? "Sending…" : `Send to kitchen · ${formatNepaliRupees(total)}`}</Button>
              </div>
            </form>
          </Modal>
        </>
      )}
    </div>
  );
}

function PlacedView({ placed, channelLabel, restaurant, address, mode, onMore }: {
  placed: { id: string; total: number };
  channelLabel: string;
  restaurant: Rest | null;
  address: string;
  mode: QrMode;
  onMore: () => void;
}) {
  const line =
    mode === "table"
      ? `for ${channelLabel} at ${restaurant?.name ?? "restaurant"}. Pay the staff when it arrives.`
      : mode === "counter"
        ? `ready at the counter at ${restaurant?.name ?? "restaurant"}. Pay when you collect.`
        : mode === "takeaway"
          ? `ready for takeaway at ${restaurant?.name ?? "restaurant"}. Collect in the queue zone.`
          : `on its way to ${address || "your address"} from ${restaurant?.name ?? "restaurant"}. Pay on delivery or via wallet.`;
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-md rounded-3xl border border-ink-100 bg-white p-8 text-center shadow-card">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50"><CheckCircle2 className="h-8 w-8 text-success" /></span>
        <h2 className="mt-4 font-display text-2xl font-bold text-ink-900">Order sent to the kitchen!</h2>
        <p className="mt-2 text-sm text-ink-500">
          Order <span className="font-mono font-bold text-brand-700">{placed.id}</span> of{" "}
          <span className="font-bold">{formatNepaliRupees(placed.total)}</span> {line}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={onMore}>Order a little more</Button>
          <Button variant="outline" href="/dashboard/customer">Track orders in my dashboard</Button>
        </div>
      </div>
    </div>
  );
}

function categoryEmoji(cuisine: string) {
  const c = cuisine.toLowerCase();
  if (c.includes("momo")) return "🥟";
  if (c.includes("burger") || c.includes("fast")) return "🍔";
  if (c.includes("biryani") || c.includes("indian")) return "🍛";
  if (c.includes("cafe") || c.includes("bakery")) return "☕";
  if (c.includes("healthy")) return "🥗";
  return "🍽️";
}