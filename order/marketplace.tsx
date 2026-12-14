"use client";

import * as React from "react";
import { apiFetch, readClientSession } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { FoodImage } from "@/components/ui/food-image";
import { Input, Textarea, Field, Select } from "@/components/ui/forms";
import { Modal } from "@/components/ui/modal";
import { AddressPicker } from "@/components/order/address-picker";
import { useToast } from "@/components/ui/toast";
import { useCustomerPrefs, type RecentOrder, type SavedAddress } from "@/lib/customer-prefs";
import { ShoppingBag, Star, Bike, Search, X, MapPin, ArrowLeft, ArrowRight, Plus, Minus, CheckCircle2, Heart, Clock } from "lucide-react";
import { cn, formatNepaliRupees, timeAgo } from "@/lib/utils";
import { quoteOrder, FREE_DELIVERY_FALLBACK, type PriceBreakdown } from "@/lib/pricing";

type QuoteResponse = PriceBreakdown & { couponError: string | null; minOrder: number; pointsAvailable: number };

const LIVE_KEY = "fa_live_order";

function persistLiveOrder(id: string) {
  try {
    window.localStorage.setItem(LIVE_KEY, JSON.stringify({ id, at: Date.now() }));
  } catch {
    /* noop */
  }
}

function clearLiveOrder(id?: string) {
  try {
    const raw = window.localStorage.getItem(LIVE_KEY);
    if (raw && (!id || (JSON.parse(raw) as { id: string }).id === id)) window.localStorage.removeItem(LIVE_KEY);
  } catch {
    /* noop */
  }
}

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

interface AddonFe {
  id: string;
  label: string;
  price: number;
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
  addons?: AddonFe[];
}

interface ComboFe {
  id: string;
  name: string;
  description: string;
  emoji: string;
  discountPct: number;
  items: { id: string; name: string; emoji: string }[];
  original: number;
  price: number;
  save: number;
}

interface CartLine {
  lineId: string;
  itemId: string;
  name: string;
  emoji: string;
  hue: string;
  qty: number;
  unitPrice: number;
  basePrice: number;
  addons: string[];
  comboId?: string;
  comboNote?: string;
}

const CART_KEY = "fa_cart";

function loadCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

function saveCart(cart: CartLine[]) {
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    /* noop */
  }
}

const lineKey = (itemId: string, comboId: string | undefined, addons: string[]) =>
  `${itemId}|${comboId ?? ""}|${[...addons].sort().join(",")}`;

export function Marketplace() {
  const { push } = useToast();
  const [restaurants, setRestaurants] = React.useState<Rest[]>([]);
  const [restaurant, setRestaurant] = React.useState<Rest | null>(null);
  const [menu, setMenu] = React.useState<MenuItemFe[]>([]);
  const [combos, setCombos] = React.useState<ComboFe[]>([]);
  const [customise, setCustomise] = React.useState<null | { item: MenuItemFe; addons: string[] }>(null);
  const [q, setQ] = React.useState("");
  const [city, setCity] = React.useState("All");
  const [cat, setCat] = React.useState("All");
  const [cities, setCities] = React.useState<string[]>([]);
  const [cats, setCats] = React.useState<{ name: string; emoji: string; hue: string }[]>([]);
  const [cart, setCart] = React.useState<CartLine[]>(() => loadCart());
  const [cartOpen, setCartOpen] = React.useState(false);
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [bookOpen, setBookOpen] = React.useState(false);
  const [booking, setBooking] = React.useState(false);
  const [placing, setPlacing] = React.useState(false);
  const [placed, setPlaced] = React.useState<{ id: string; total: number; restaurantId: string; orderType: string } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [menuLoading, setMenuLoading] = React.useState(false);
  const [coupons, setCoupons] = React.useState<any[]>([]);
  const [coupon, setCoupon] = React.useState<any>(null);
  const [couponInput, setCouponInput] = React.useState("");
  const [orderType, setOrderType] = React.useState<"DELIVERY" | "DINE_IN" | "TAKEAWAY">("DELIVERY");
  const [points, setPoints] = React.useState(0);
  const [usePoints, setUsePoints] = React.useState("");
  const [serverQuote, setServerQuote] = React.useState<QuoteResponse | null>(null);
  const [favOnly, setFavOnly] = React.useState(false);
  const [recentFromApi, setRecentFromApi] = React.useState<RecentOrder[]>([]);
  const [selectedAddressId, setSelectedAddressId] = React.useState<string | null>(null);
  const [contactName, setContactName] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [note, setNote] = React.useState("");
  const [payMethod, setPayMethod] = React.useState("Cash on Delivery");
  const [checkoutError, setCheckoutError] = React.useState<string | null>(null);
  const {
    favorites,
    addresses,
    recent,
    toggleFavorite,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    recordOrder,
  } = useCustomerPrefs("u_cust1");

  React.useEffect(() => {
    let alive = true;
    apiFetch<{ restaurants: Rest[]; cities: string[]; categories: typeof cats; coupons: any[] }>("market").then((d) => {
      if (!alive) return;
      setRestaurants(d.restaurants);
      setCities(d.cities);
      setCats(d.categories ?? []);
      setCoupons(d.coupons ?? []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  React.useEffect(() => {
    saveCart(cart);
  }, [cart]);

  // Pull a few past orders so "Order again" is populated for signed-in demo customers.
  React.useEffect(() => {
    const session = readClientSession();
    if (!session) return;
    let alive = true;
    apiFetch<{ orders: any[] }>(`customer/orders?customerId=${session.id}`)
      .then((d) => {
        if (!alive) return;
        const seen = new Set<string>();
        const rows: RecentOrder[] = [];
        for (const o of d.orders ?? []) {
          if (!o.restaurantId || seen.has(o.restaurantId)) continue;
          seen.add(o.restaurantId);
          rows.push({
            restaurantId: o.restaurantId,
            restaurantName: o.restaurantName,
            orderId: o.id,
            total: o.total,
            items: (o.items ?? []).reduce((a: number, i: any) => a + (Number(i.qty) || 0), 0),
            at: o.placedAt,
          });
          if (rows.length >= 4) break;
        }
        setRecentFromApi(rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const openRestaurant = async (r: Rest) => {
    setRestaurant(r);
    setCart([]);
    setPlaced(null);
    setCombos([]);
    setCustomise(null);
    setMenuLoading(true);
    const d = await apiFetch<{ featured: MenuItemFe[]; combos: ComboFe[] }>(`market?restaurantId=${r.id}`);
    setMenu(d.featured ?? []);
    setCombos(d.combos ?? []);
    setMenuLoading(false);
  };

  // Deep links: /order?restaurant=<id> (order again) and /order?favorites=1.
  React.useEffect(() => {
    if (loading || !restaurants.length) return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("favorites") === "1") setFavOnly(true);
    const restaurantId = sp.get("restaurant");
    if (!restaurantId) return;
    const hit = restaurants.find((r) => r.id === restaurantId);
    if (hit) void openRestaurant(hit);
    else push("That restaurant isn't available in this demo right now.", "error");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, restaurants]);

  const openRecent = (order: RecentOrder) => {
    const hit = restaurants.find((r) => r.id === order.restaurantId);
    if (!hit) {
      push(`${order.restaurantName} isn't available in this demo right now.`, "error");
      return;
    }
    void openRestaurant(hit);
  };

  const handleAddAddress = (input: Omit<SavedAddress, "id">) => {
    const saved = addAddress(input);
    setSelectedAddressId(saved.id);
    setContactPhone(saved.phone);
  };

  const handleDeleteAddress = (id: string) => {
    const remaining = deleteAddress(id);
    if (selectedAddressId === id) {
      const fallback = remaining.find((a) => a.isDefault) ?? remaining[0];
      setSelectedAddressId(fallback?.id ?? null);
    }
  };

  const handleSetDefaultAddress = (id: string) => {
    setDefaultAddress(id);
    setSelectedAddressId(id);
  };

  const backToBrowse = () => {
    setRestaurant(null);
    setMenu([]);
    setCombos([]);
    setCart([]);
    setCartOpen(false);
    setPlaced(null);
  };

  const pushLine = (line: Omit<CartLine, "qty">) => {
    setCart((c) => {
      const ex = c.find((l) => l.lineId === line.lineId);
      if (ex) return c.map((l) => (l.lineId === line.lineId ? { ...l, qty: l.qty + 1 } : l));
      return [...c, { ...line, qty: 1 }];
    });
  };

  const addItem = (m: MenuItemFe, addons: string[] = []) => {
    const addonTotal = (m.addons ?? []).filter((a) => addons.includes(a.label)).reduce((s, a) => s + a.price, 0);
    pushLine({
      lineId: lineKey(m.id, undefined, addons),
      itemId: m.id,
      name: m.name,
      emoji: m.emoji,
      hue: m.imageHue,
      unitPrice: m.basePrice + addonTotal,
      basePrice: m.basePrice,
      addons,
    });
    push(`${m.name}${addons.length ? ` + ${addons.join(", ")}` : ""} added to cart`);
  };

  const requestAdd = (m: MenuItemFe) => {
    if (m.addons?.length) setCustomise({ item: m, addons: [] });
    else addItem(m);
  };

  const confirmCustomise = () => {
    if (!customise) return;
    addItem(customise.item, customise.addons);
    setCustomise(null);
  };

  const addCombo = (c: ComboFe) => {
    pushLine({
      lineId: lineKey(c.id, c.id, []),
      itemId: c.id,
      name: c.name,
      emoji: c.emoji,
      hue: "hsl(24 90% 52%)",
      unitPrice: c.price,
      basePrice: c.price,
      addons: [],
      comboId: c.id,
      comboNote: c.items.map((i) => i.name).join(" + "),
    });
    push(`${c.name} added to cart — saved ${formatNepaliRupees(c.save)}`);
  };

  const inCart = (itemId: string, addons: string[] = []) => cart.find((l) => l.lineId === lineKey(itemId, undefined, addons));
  const comboInCart = (comboId: string) => cart.find((l) => l.comboId === comboId);

  const setQty = (lineId: string, delta: number) => {
    setCart((c) =>
      c
        .map((l) => (l.lineId === lineId ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0),
    );
  };

  const subtotal = cart.reduce((a, l) => a + l.qty * l.unitPrice, 0);
  const pointsUsed = Math.min(Math.max(0, Math.floor(Number(usePoints) || 0)), points);

  // Single source of truth: same module the API uses. The server quote (when it
  // arrives) replaces these numbers so the cart can never disagree with checkout.
  const local = quoteOrder({
    itemSubtotal: subtotal,
    orderType,
    restaurantDeliveryFee: restaurant?.deliveryFee ?? 0,
    restaurantId: restaurant?.id ?? null,
    coupon,
    pointsRedeemed: pointsUsed,
  });
  const price = serverQuote ?? local;
  const delivery = price.deliveryFee;
  const serviceFee = price.serviceFee;
  const tax = price.tax;
  const discount = price.discount;
  const total = price.total;
  const couponError = serverQuote ? serverQuote.couponError : local.couponError;

  // Reconcile with the authoritative server quote on every cart/coupon/points change.
  // Until it lands we show the local shared-module numbers, which use identical rules.
  React.useEffect(() => {
    if (!restaurant || cart.length === 0) {
      setServerQuote(null);
      return;
    }
    let live = true;
    const t = setTimeout(() => {
      apiFetch<QuoteResponse>("orders/quote", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: restaurant.id,
          orderType,
          couponCode: coupon?.code,
          usePoints: pointsUsed,
          items: cart.map((l) => ({
            itemId: l.comboId ? undefined : l.itemId,
            comboId: l.comboId,
            name: l.name,
            qty: l.qty,
            addons: l.addons,
          })),
        }),
      })
        .then((d) => {
          if (live) setServerQuote(d);
        })
        .catch(() => {
          if (live) setServerQuote(null);
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [restaurant, cart, orderType, coupon?.code, pointsUsed]);

  const openCheckout = () => {
    setCartOpen(false);
    setCheckoutOpen(true);
    setCheckoutError(null);
    const session = readClientSession();
    const fallback = addresses.find((a) => a.isDefault) ?? addresses[0];
    setContactName(session?.name ?? "");
    setContactPhone(session?.phone ?? fallback?.phone ?? "");
    setSelectedAddressId(fallback?.id ?? null);
    setNote("");
    setPayMethod("Cash on Delivery");
    apiFetch<{ account: { points: number } }>("customer/loyalty?customerId=u_cust1").then((d) => setPoints(d.account?.points ?? 0)).catch(() => setPoints(0));
    setUsePoints("");
  };

  const tryCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const hit = coupons.find((c) => c.code === code);
    if (!hit) {
      push(`Coupon ${code} doesn't exist.`, "error");
      return;
    }
    if (!restaurant || (hit.restaurantId && hit.restaurantId !== restaurant.id)) {
      push(`${code} only works at ${restaurants.find((r) => r.id === hit.restaurantId)?.name ?? "the issuing restaurant"}.`, "error");
      return;
    }
    if (subtotal < hit.minOrder) {
      push(`${code} needs a minimum order of ${formatNepaliRupees(hit.minOrder)}.`, "error");
      return;
    }
    setCoupon(hit);
    setCouponInput("");
    const preview = quoteOrder({
      itemSubtotal: subtotal,
      orderType,
      restaurantDeliveryFee: restaurant?.deliveryFee ?? 0,
      restaurantId: restaurant?.id ?? null,
      coupon: hit,
      pointsRedeemed: 0,
    });
    push(`${code} applied — ${formatNepaliRupees(preview.discount)} off this order.`);
  };

  const recentOrders = React.useMemo(() => {
    const seen = new Set<string>();
    return [...recent, ...recentFromApi]
      .filter((o) => {
        if (seen.has(o.restaurantId)) return false;
        seen.add(o.restaurantId);
        return true;
      })
      .slice(0, 4);
  }, [recent, recentFromApi]);

  const filtered = restaurants.filter((r) => {
    const okQ = !q || r.name.toLowerCase().includes(q.toLowerCase()) || r.cuisine.toLowerCase().includes(q.toLowerCase()) || r.tagline.toLowerCase().includes(q.toLowerCase());
    const okC = city === "All" || r.city === city;
    const okF = !favOnly || favorites.includes(r.id);
    return okQ && okC && okF;
  });

  const checkoutForm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = contactName.trim();
    const phone = contactPhone.trim();
    const address = addresses.find((a) => a.id === selectedAddressId) ?? null;
    if (!restaurant || cart.length === 0) {
      setCheckoutError("Your cart is empty. Add something before checking out.");
      return;
    }
    if (!name) {
      setCheckoutError("Enter the name for this order.");
      return;
    }
    if (!/^\+?\d{7,15}$/.test(phone.replace(/[\s-]/g, ""))) {
      setCheckoutError("Enter a valid phone number so the rider can reach you.");
      return;
    }
    if (orderType === "DELIVERY" && !address) {
      setCheckoutError("Choose a saved address or add a new delivery address.");
      return;
    }
    if (subtotal < restaurant.minOrder) {
      setCheckoutError(`This restaurant has a ${formatNepaliRupees(restaurant.minOrder)} minimum order.`);
      return;
    }
    setCheckoutError(null);
    setPlacing(true);
    const itemCount = cart.reduce((a, l) => a + l.qty, 0);
    try {
      const deliveryAddress = address ? `${address.line}, ${address.area}, ${address.city}` : "";
      const res = await apiFetch<{ order: { id: string }; total: number; discount: number }>("orders", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: restaurant.id,
          customerName: name,
          customerPhone: phone,
          customerId: "u_cust1",
          orderType,
          ...(orderType === "DELIVERY" ? { address: deliveryAddress } : {}),
          note,
          items: cart.map((l) => ({
            itemId: l.itemId,
            name: l.name,
            qty: l.qty,
            unitPrice: l.unitPrice,
            ...(l.comboId ? { comboId: l.comboId } : {}),
            ...(l.addons.length ? { addons: l.addons } : {}),
          })),
          ...(payMethod === "Foodailo Wallet" ? { payWithWallet: true } : {}),
          ...(coupon && !couponError ? { couponCode: coupon.code } : {}),
          ...(pointsUsed > 0 ? { usePoints: price.pointsRedeemed } : {}),
        }),
      });
      recordOrder({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        orderId: res.order.id,
        total: res.total,
        items: itemCount,
        at: new Date().toISOString(),
      });
      setPlaced({ id: res.order.id, total: res.total, restaurantId: restaurant.id, orderType });
      persistLiveOrder(res.order.id);
      setCartOpen(false);
      setCheckoutOpen(false);
      setCart([]);
      setCoupon(null);
      setRestaurant(null);
      setMenu([]);
      push(`${payMethod === "Foodailo Wallet" ? "Paid with wallet · " : ""}Order ${res.order.id} placed${pointsUsed > 0 ? ` · ${pointsUsed} points redeemed` : ""}${coupon ? ` · ${coupon.code} saved ${formatNepaliRupees(res.discount)}` : ""} — track it live here.`);
    } catch (err) {
      const message = err instanceof Error ? err.message.replace(/^Error:\s*/, "") : "Could not place order (demo API).";
      setCheckoutError(message);
      push(message, "error");
    } finally {
      setPlacing(false);
    }
  };

  const bookForm = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!restaurant) return;
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "");
    const phone = String(fd.get("phone") || "");
    const date = String(fd.get("date") || "");
    const time = String(fd.get("time") || "");
    const guests = Number(fd.get("guests") || 2);
    if (!name || !phone || !date || !time) {
      push("Name, phone, date and time are required.", "error");
      return;
    }
    setBooking(true);
    try {
      const res = await apiFetch<{ reservation: { id: string } }>("reservations", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: restaurant.id,
          customerId: "u_cust1",
          customerName: name,
          customerPhone: phone,
          date,
          time,
          guests,
          occasion: String(fd.get("occasion") || ""),
          note: String(fd.get("note") || ""),
        }),
      });
      setBookOpen(false);
      push(`Table request ${res.reservation.id} sent to ${restaurant.name} — awaiting confirmation.`);
    } catch {
      push("Could not book a table (demo API).", "error");
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream">
      {/* Top bar */}
      <div className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
        <div className="container-x flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {restaurant ? (
              <button onClick={backToBrowse} className="flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink-600 hover:bg-ink-50">
                <ArrowLeft className="h-4 w-4" /> Restaurants
              </button>
            ) : (
              <span className="font-display text-lg font-bold text-ink-900">
                Order <span className="text-gradient">Food</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {!restaurant && (
              <div className="hidden sm:flex items-center gap-2">
                <Select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Filter restaurants by city" className="h-10 w-40 py-0">
                  <option>All</option>
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </div>
            )}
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

      <div className="container-x py-8">
        {placed && !restaurant ? (
          <CancelPlaced placed={placed} onBrowse={backToBrowse} />
        ) : !restaurant ? (
          <>
            <div className="relative mx-auto max-w-2xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-400" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search momo, biryani, burgers, restaurants…" className="h-14 pl-12 text-base" />
            </div>

            <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
              {[{ name: "All", emoji: "✨" }, ...cats].map((c) => (
                <button
                  key={c.name}
                  onClick={() => setCat(c.name)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                    cat === c.name ? "border-brand-800 bg-brand-800 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-300",
                  )}
                >
                  <span>{c.emoji}</span> {c.name}
                </button>
              ))}
              {favorites.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFavOnly((v) => !v)}
                  aria-pressed={favOnly}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                    favOnly ? "border-brand-800 bg-brand-800 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-300",
                  )}
                >
                  <Heart className={cn("h-3.5 w-3.5", favOnly && "fill-current")} /> Favourites
                  <span className={cn("rounded-full px-1.5 text-[10px] font-bold", favOnly ? "bg-white/20" : "bg-ink-100 text-ink-600")}>{favorites.length}</span>
                </button>
              )}
            </div>

            {recentOrders.length > 0 && (
              <section className="mt-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-ink-900">Order again</h2>
                    <p className="text-xs text-ink-500">Your recent restaurants, ready in one tap.</p>
                  </div>
                  <Clock className="hidden h-4 w-4 text-ink-400 sm:block" />
                </div>
                <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
                  {recentOrders.map((o) => (
                    <button
                      key={o.restaurantId}
                      type="button"
                      onClick={() => openRecent(o)}
                      className="group flex min-w-[230px] max-w-[280px] items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-soft"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-lg">🍽️</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-ink-900">{o.restaurantName}</span>
                        <span className="block truncate text-[11px] text-ink-500">
                          {timeAgo(o.at)} · {o.items} {o.items === 1 ? "item" : "items"} · {formatNepaliRupees(o.total)}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-brand-700 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="mt-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-ink-900">
                  {favOnly
                    ? "Your favourite restaurants"
                    : cat === "All"
                      ? q
                        ? `Results for "${q}"`
                        : "Restaurants near you"
                      : `${cat} restaurants`}
                </h2>
                <span className="text-xs text-ink-500">{filtered.length} found</span>
              </div>

              {loading ? (
                <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-72 animate-pulse rounded-2xl bg-ink-100" />
                  ))}
                </div>
              ) : (
                <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((r) => {
                    const favourite = favorites.includes(r.id);
                    return (
                      <div
                        key={r.id}
                        className="group relative overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-soft"
                      >
                        <button type="button" onClick={() => openRestaurant(r)} className="block w-full text-left">
                          <div className="relative">
                            <FoodImage hue={r.imageHue} emoji={categoryEmoji(r.cuisine)} label={r.name} className="transition-transform duration-300 group-hover:scale-105" />
                            {r.verified && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-brand-800 shadow">✓ Foodailo Verified</span>}
                            <span className="absolute bottom-3 right-3 rounded-full bg-ink-900/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
                              {r.deliveryTimeMin} min
                            </span>
                          </div>
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-display font-bold text-ink-900">{r.name}</p>
                                <p className="text-xs text-ink-500">{r.cuisine} · {r.area}, {r.city}</p>
                              </div>
                              <span className="flex items-center gap-1 rounded-lg bg-green-50 px-2 py-1 text-xs font-bold text-green-800">
                                <Star className="h-3 w-3 fill-current" /> {r.rating}
                              </span>
                            </div>
                            <div className="mt-3 flex items-center justify-between rounded-xl bg-cream px-3 py-2 text-xs text-ink-600">
                              <span className="flex items-center gap-1.5"><Bike className="h-3.5 w-3.5 text-brand-700" /> Rs. {r.deliveryFee} delivery</span>
                              <span>min Rs. {r.minOrder}</span>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(r.id)}
                          aria-pressed={favourite}
                          aria-label={favourite ? `Remove ${r.name} from favourites` : `Save ${r.name} to favourites`}
                          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-ink-500 shadow ring-1 ring-ink-100 transition-colors hover:text-brand-700"
                        >
                          <Heart className={cn("h-4 w-4", favourite && "fill-brand-600 text-brand-600")} />
                        </button>
                      </div>
                    );
                  })}
                  {!loading && filtered.length === 0 && (
                    <div className="col-span-full rounded-2xl border border-dashed border-ink-200 py-16 text-center text-sm text-ink-500">
                      {favOnly ? (
                        <>
                          No favourites yet. Tap the <Heart className="mx-1 inline h-3.5 w-3.5 text-brand-700" /> on any restaurant to save it here.
                        </>
                      ) : (
                        "No restaurants match your filters. Try another city or search."
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <RestaurantMenuView
            restaurant={restaurant}
            menu={menu}
            combos={combos}
            loading={menuLoading}
            cart={cart}
            onAdd={requestAdd}
            onAddCombo={addCombo}
            inCart={inCart}
            comboInCart={comboInCart}
            onQty={setQty}
            onCheckout={() => setCheckoutOpen(true)}
            onBook={() => setBookOpen(true)}
            isFavorite={favorites.includes(restaurant.id)}
            onToggleFavorite={() => toggleFavorite(restaurant.id)}
          />
        )}
      </div>

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <h3 className="font-display text-lg font-bold text-ink-900">Your cart</h3>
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
                    <div key={l.lineId} className="rounded-xl border border-ink-100 p-2.5">
                      <div className="flex items-center gap-3">
                        <FoodImage hue={l.hue} emoji={l.emoji} className="h-12 w-12 shrink-0 rounded-lg" ratio="aspect-square" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink-900">{l.name}</p>
                          {l.comboNote && <p className="truncate text-[11px] text-ink-400">{l.comboNote}</p>}
                          {l.addons.length > 0 && <p className="truncate text-[11px] text-brand-700">+ {l.addons.join(", ")}</p>}
                          <p className="text-xs text-ink-400">{l.qty} × {formatNepaliRupees(l.unitPrice)}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => setQty(l.lineId, -1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600 hover:bg-ink-200"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                          <button onClick={() => setQty(l.lineId, 1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-ink-100 px-5 py-4">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-ink-500"><span>Subtotal</span><span>{formatNepaliRupees(subtotal)}</span></div>
                    {delivery > 0 && <div className="flex justify-between text-ink-500"><span>Delivery</span><span>{formatNepaliRupees(delivery)}</span></div>}
                    <div className="flex justify-between text-ink-500"><span>Service fee</span><span>{formatNepaliRupees(serviceFee)}</span></div>
                    <div className="flex justify-between text-ink-500"><span>GST (5%)</span><span>{formatNepaliRupees(tax)}</span></div>
                    <div className="flex justify-between pt-1 text-base font-bold text-ink-900"><span>Total</span><span>{formatNepaliRupees(total)}</span></div>
                    {orderType === "DELIVERY" && subtotal < FREE_DELIVERY_FALLBACK && restaurant && (
                      <p className="rounded-lg bg-amber-50 px-2 py-1.5 text-xs text-amber-800">Add Rs. {(FREE_DELIVERY_FALLBACK - subtotal).toLocaleString("en-IN")} more for free delivery.</p>
                    )}
                  </div>
                  <Button className="mt-4 w-full" onClick={openCheckout}>Checkout · {formatNepaliRupees(total)}</Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Checkout */}
      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Place your order">
        <form onSubmit={checkoutForm} className="space-y-4">
          <Field label="Order type">
            <div className="grid grid-cols-3 gap-2">
              {(["DELIVERY", "DINE_IN", "TAKEAWAY"] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-bold transition-colors",
                    orderType === t ? "border-brand-600 bg-brand-600 text-white" : "border-ink-200 bg-white text-ink-600 hover:border-brand-300",
                  )}
                >
                  {t === "DELIVERY" ? "🚚 Delivery" : t === "DINE_IN" ? "🍽️ Dine-in" : "🥡 Takeaway"}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Your name" autoComplete="name" />
            </Field>
            <Field label="Phone">
              <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+977 98…" inputMode="tel" autoComplete="tel" />
            </Field>
          </div>
          {orderType === "DELIVERY" && (
            <Field label="Delivery address" hint="Saved on this device for next time.">
              <AddressPicker
                addresses={addresses}
                selectedId={selectedAddressId}
                onSelect={(id) => {
                  setSelectedAddressId(id);
                  const chosen = addresses.find((a) => a.id === id);
                  if (chosen?.phone) setContactPhone(chosen.phone);
                }}
                onAdd={handleAddAddress}
                onDelete={handleDeleteAddress}
                onSetDefault={handleSetDefaultAddress}
              />
            </Field>
          )}
          <Field label="Note (optional)">
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="No onion, extra chutney, call on arrival…" />
          </Field>
          <Field label="Payment method">
            <div className="space-y-2">
              <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} aria-label="Payment method">
                <option>Cash on Delivery</option>
                <option>Foodailo Wallet</option>
              </Select>
              <p className="text-[11px] leading-relaxed text-ink-500">
                Wallet pays instantly from demo account <span className="font-mono">u_cust1</span> and marks the order PAID — refunds for cancellations land here.
              </p>
            </div>
          </Field>
          <Field label={`Foodailo Points (${points.toLocaleString("en-IN")} available)`}>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={points}
                value={usePoints}
                onChange={(e) => setUsePoints(e.target.value)}
                placeholder="0"
              />
              <Button type="button" variant="outline" onClick={() => setUsePoints(String(points))}>Use all</Button>
            </div>
            <p className="text-[11px] text-ink-400">
              1 point = Rs. 1 off · min {100} points per redemption · apply on the bill before payment.
            </p>
          </Field>
          <Field label="Promo code">
            {coupon ? (
              <div className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50/70 px-3 py-2.5">
                <div>
                  <p className="font-mono text-sm font-bold text-brand-700">{coupon.code}</p>
                  <p className="text-[11px] text-ink-500">− {formatNepaliRupees(discount)} applied · {coupon.title}</p>
                </div>
                <button type="button" onClick={() => setCoupon(null)} className="text-xs font-semibold text-ink-400 hover:text-danger">Remove</button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="e.g. WELCOME30" />
                <Button type="button" variant="outline" onClick={tryCoupon}>Apply</Button>
              </div>
            )}
            {!coupon && coupons.length > 0 && (
              <p className="text-[11px] text-ink-400">Try <span className="font-mono">WELCOME30</span> (Rs. 30 off, min Rs. 99) or <span className="font-mono">MOMO10</span> at momo spots.</p>
            )}
          </Field>
          <p className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-500">
            Realtime booking via <code className="font-mono">POST /api/orders</code> — you'll watch the kitchen and rider move this order below.
          </p>
          <div className="space-y-1 rounded-xl border border-ink-100 px-3 py-2.5 text-sm">
            <div className="flex justify-between text-ink-500"><span>Item subtotal</span><span>{formatNepaliRupees(price.itemSubtotal)}</span></div>
            {delivery > 0 && <div className="flex justify-between text-ink-500"><span>Delivery</span><span>{formatNepaliRupees(delivery)}</span></div>}
            <div className="flex justify-between text-ink-500"><span>{orderType === "DINE_IN" ? "Dine-in" : orderType === "TAKEAWAY" ? "Takeaway" : "Service"} fee</span><span>{formatNepaliRupees(serviceFee)}</span></div>
            <div className="flex justify-between text-ink-500"><span>GST &amp; service tax (5%)</span><span>{formatNepaliRupees(tax)}</span></div>
            {discount > 0 && <div className="flex justify-between font-semibold text-success"><span>{coupon?.code}</span><span>− {formatNepaliRupees(discount)}</span></div>}
            {price.pointsRedeemed > 0 && <div className="flex justify-between font-semibold text-brand-700"><span>Loyalty points</span><span>− {formatNepaliRupees(price.pointsRedeemed)}</span></div>}
            <div className="flex justify-between border-t border-ink-100 pt-1.5 font-bold text-ink-900"><span>Total</span><span>{formatNepaliRupees(total)}</span></div>
          </div>
          {couponError && (
            <p className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs font-semibold text-danger">{couponError}</p>
          )}
          {checkoutError && (
            <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
              <span>{checkoutError}</span>
              <button type="button" onClick={() => setCheckoutError(null)} aria-label="Dismiss error" className="shrink-0 rounded p-0.5 text-red-500 hover:bg-red-100 hover:text-red-700">
                ×
              </button>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCheckoutOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={placing}>{placing ? "Placing…" : `Place order · ${formatNepaliRupees(total)}`}</Button>
          </div>
        </form>
      </Modal>

      {/* Add-on picker */}
      <Modal
        open={!!customise}
        onClose={() => setCustomise(null)}
        title={customise ? `Customise — ${customise.item.name}` : "Customise"}
        size="sm"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-sm font-bold text-ink-900">
              {formatNepaliRupees(
                (customise?.item.basePrice ?? 0) +
                  (customise?.item.addons ?? [])
                    .filter((a) => customise?.addons.includes(a.label))
                    .reduce((s, a) => s + a.price, 0),
              )}
            </span>
            <div className="flex gap-2">
              <button onClick={() => setCustomise(null)} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
              <button onClick={confirmCustomise} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">Add to cart</button>
            </div>
          </div>
        }
      >
        {customise && (
          <div className="space-y-3">
            <p className="text-xs text-ink-400">Optional extras — pick what you'd like.</p>
            {(customise.item.addons ?? []).map((a) => {
              const on = customise.addons.includes(a.label);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() =>
                    setCustomise((c) =>
                      c
                        ? { ...c, addons: on ? c.addons.filter((x) => x !== a.label) : [...c.addons, a.label] }
                        : c,
                    )
                  }
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition",
                    on ? "border-brand-500 bg-brand-50/70" : "border-ink-200 hover:border-brand-300",
                  )}
                >
                  <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", on ? "border-brand-600 bg-brand-600 text-white" : "border-ink-300")}>
                    {on && <CheckCircle2 className="h-3.5 w-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-ink-800">{a.label}</span>
                  <span className="shrink-0 text-sm font-bold text-brand-700">+ {formatNepaliRupees(a.price)}</span>
                </button>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Table reservation */}
      <Modal open={bookOpen} onClose={() => setBookOpen(false)} title={`Book a table${restaurant ? ` · ${restaurant.name}` : ""}`}>
        <form onSubmit={bookForm} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <Input name="name" placeholder="Your name" />
            </Field>
            <Field label="Phone">
              <Input name="phone" placeholder="+977 98…" />
            </Field>
            <Field label="Date">
              <Input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
            </Field>
            <Field label="Time">
              <Select name="time" defaultValue="19:00" aria-label="Reservation time">
                {["12:00", "12:30", "13:00", "13:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <Field label="Guests">
              <Select name="guests" defaultValue="2" aria-label="Number of guests">
                {Array.from({ length: 12 }).map((_, i) => (
                  <option key={i + 1}>{i + 1}</option>
                ))}
              </Select>
            </Field>
            <Field label="Occasion (optional)">
              <Select name="occasion" defaultValue="" aria-label="Occasion">
                <option value="">None</option>
                {["Birthday", "Anniversary", "Business dinner", "Family get-together", "Date night"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Special request (optional)">
            <Textarea name="note" rows={2} placeholder="Window table, high chair, allergies…" />
          </Field>
          <p className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-500">
            Sends a booking request via <code className="font-mono">POST /api/reservations</code>. The restaurant confirms it in their Reservations tab.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setBookOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={booking}>{booking ? "Sending…" : "Request table"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function RestaurantMenuView({
  restaurant,
  menu,
  combos,
  loading,
  cart,
  onAdd,
  onAddCombo,
  inCart,
  comboInCart,
  onQty,
  onCheckout,
  onBook,
  isFavorite,
  onToggleFavorite,
}: {
  restaurant: Rest;
  menu: MenuItemFe[];
  combos: ComboFe[];
  loading?: boolean;
  cart: CartLine[];
  onAdd: (m: MenuItemFe) => void;
  onAddCombo: (c: ComboFe) => void;
  inCart: (itemId: string, addons?: string[]) => CartLine | undefined;
  comboInCart: (comboId: string) => CartLine | undefined;
  onQty: (lineId: string, d: number) => void;
  onCheckout: () => void;
  onBook: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}) {
  const cats = Array.from(new Set(menu.map((m) => m.categoryName)));
  return (
    <div>
      <div className="flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
        <FoodImage hue={restaurant.imageHue} emoji={categoryEmoji(restaurant.cuisine)} className="h-20 w-20 rounded-2xl" ratio="aspect-square" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-ink-900">{restaurant.name}</h1>
            {restaurant.verified && <Badge tone="brand">✓ Verified</Badge>}
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? `Remove ${restaurant.name} from favourites` : `Save ${restaurant.name} to favourites`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              <Heart className={cn("h-4 w-4", isFavorite && "fill-brand-600 text-brand-600")} />
            </button>
          </div>
          <p className="text-sm text-ink-500">{restaurant.cuisine} · {restaurant.area}, {restaurant.city}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-500">
            <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {restaurant.rating} ({restaurant.reviewCount})</span>
            <span className="flex items-center gap-1"><Bike className="h-3.5 w-3.5" /> {restaurant.deliveryTimeMin} min · Rs. {restaurant.deliveryFee}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> Min order Rs. {restaurant.minOrder}</span>
          </div>
        </div>
        <Button variant="outline" size="sm" className="hidden shrink-0 self-start sm:inline-flex" onClick={onBook}>Book a table</Button>
      </div>

      {!loading && combos.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-ink-900">Combos</h2>
            <Badge tone="brand">{combos.length} bundles</Badge>
            <span className="text-xs text-ink-400">save more than buying separately</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {combos.map((c) => {
              const held = comboInCart(c.id);
              return (
                <div key={c.id} className="flex flex-col rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50/70 to-white p-4 shadow-card">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">{c.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold text-ink-900">{c.name}</p>
                      {c.description && <p className="line-clamp-1 text-[11px] text-ink-400">{c.description}</p>}
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-ink-500">
                    {c.items.map((i) => `${i.emoji} ${i.name}`).join("  +  ")}
                  </p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <span className="text-lg font-bold text-brand-700">{formatNepaliRupees(c.price)}</span>
                      <span className="ml-2 text-xs text-ink-400 line-through">{formatNepaliRupees(c.original)}</span>
                      <p className="text-[11px] font-semibold text-green-700">Save {formatNepaliRupees(c.save)} · {c.discountPct}% off</p>
                    </div>
                    {held ? (
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => onQty(held.lineId, -1)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-ink-600 shadow-sm hover:bg-ink-100"><Minus className="h-4 w-4" /></button>
                        <span className="w-5 text-center text-sm font-bold">{held.qty}</span>
                        <button onClick={() => onQty(held.lineId, 1)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-4 w-4" /></button>
                      </div>
                    ) : (
                      <button onClick={() => onAddCombo(c)} className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-bold text-white hover:bg-brand-700">ADD +</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex animate-pulse items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3">
              <div className="h-16 w-16 shrink-0 rounded-xl bg-ink-100" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 rounded bg-ink-100" />
                <div className="h-3 w-4/5 rounded bg-ink-50" />
                <div className="h-4 w-16 rounded bg-ink-100" />
              </div>
            </div>
          ))}
        </div>
      ) : cats.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-ink-200 py-16 text-center text-sm text-ink-400">
          Menu not published yet. Check back soon.
        </div>
      ) : (
        <div className="mt-6 space-y-8">
        {cats.map((c) => (
          <div key={c}>
            <h2 className="mb-3 font-display text-lg font-bold text-ink-900">{c}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menu.filter((m) => m.categoryName === c).map((m) => {
                const plain = inCart(m.id);
                const extras = cart.filter((l) => l.itemId === m.id && l.addons.length > 0);
                return (
                  <div key={m.id} className="flex flex-col rounded-2xl border border-ink-100 bg-white p-3 shadow-card transition-shadow hover:shadow-soft">
                    <div className="flex items-start gap-3">
                      <FoodImage hue={m.imageHue} emoji={m.emoji} className="h-16 w-16 shrink-0 rounded-xl" ratio="aspect-square" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{m.name}</p>
                        <p className="line-clamp-2 text-xs text-ink-400">{m.description}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2">
                      <div>
                        <span className="text-sm font-bold text-ink-900">{formatNepaliRupees(m.basePrice)}</span>
                        {!!m.addons?.length && (
                          <p className="text-[11px] text-ink-400">+ {m.addons.length} optional {m.addons.length === 1 ? "add-on" : "add-ons"}</p>
                        )}
                      </div>
                      {plain ? (
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => onQty(plain.lineId, -1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600 hover:bg-ink-200"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-5 text-center text-sm font-bold">{plain.qty}</span>
                          <button onClick={() => onQty(plain.lineId, 1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                      ) : (
                        <button onClick={() => onAdd(m)} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700">
                          {m.addons?.length ? "ADD +" : "ADD"}
                        </button>
                      )}
                    </div>
                    {extras.length > 0 && (
                      <div className="mt-2 space-y-1 border-t border-dashed border-ink-100 pt-2">
                        {extras.map((l) => (
                          <div key={l.lineId} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="min-w-0 flex-1 truncate text-ink-500">+ {l.addons.join(", ")}</span>
                            <span className="flex shrink-0 items-center gap-1.5">
                              <span className="font-semibold text-ink-600">×{l.qty}</span>
                              <button onClick={() => onQty(l.lineId, -1)} className="flex h-5 w-5 items-center justify-center rounded bg-ink-100 text-ink-500 hover:bg-ink-200"><Minus className="h-3 w-3" /></button>
                              <button onClick={() => onQty(l.lineId, 1)} className="flex h-5 w-5 items-center justify-center rounded bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-3 w-3" /></button>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        </div>
      )}

      {cart.length > 0 && (
        <div className="sticky bottom-4 mt-8">
          <button onClick={onCheckout} className="mx-auto flex items-center gap-3 rounded-full bg-ink-900 px-6 py-3.5 font-semibold text-white shadow-2xl hover:bg-ink-800">
            <ShoppingBag className="h-5 w-5 text-brand-400" />
            {cart.reduce((a, l) => a + l.qty, 0)} items · {cart.reduce((a, l) => a + l.qty * l.unitPrice, 0).toLocaleString("en-IN")} NPR
            <span className="rounded-full bg-brand-600 px-3 py-1 text-xs">Checkout</span>
          </button>
        </div>
      )}
    </div>
  );
}

function CancelPlaced({ placed, onBrowse }: { placed: { id: string; total: number; restaurantId: string; orderType: string }; onBrowse: () => void }) {
  const { push } = useToast();
  const [order, setOrder] = React.useState<any>(null);
  const [loadedAt, setLoadedAt] = React.useState(0);
  const [cancelling, setCancelling] = React.useState(false);

  const refresh = React.useCallback(() => {
    apiFetch<{ orders: any[] }>("customer/orders?customerId=u_cust1")
      .then((d) => {
        const hit = d.orders?.find((o) => o.id === placed.id);
        if (hit) setOrder(hit);
        setLoadedAt(Date.now());
      })
      .catch(() => setLoadedAt(Date.now()));
  }, [placed.id]);

  React.useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }, [refresh]);

  const cancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await apiFetch<{ order: any }>("orders/cancel", {
        method: "POST",
        body: JSON.stringify({ orderId: placed.id, customerId: "u_cust1" }),
      });
      setOrder(res.order);
      clearLiveOrder(placed.id);
      push(`Order ${placed.id} cancelled — ${res.order.paymentStatus === "REFUNDED" ? "wallet refunded" : "no charge"}.`);
    } catch (err) {
      push(err instanceof Error ? err.message.replace(/^Error:\s*/, "") : "Could not cancel the order.", "error");
    } finally {
      setCancelling(false);
    }
  };

  const statusTone = (s?: string) => {
    if (!s || s === "PENDING") return "text-ink-400 bg-ink-50";
    if (s === "DELIVERED" || s === "REFUNDED") return "text-success bg-green-50";
    if (s === "CANCELLED" || s === "FAILED") return "text-danger bg-red-50";
    return "text-brand-700 bg-brand-50";
  };

  const milestone = (idx: number, label: string, done: boolean) => (
    <div className="flex items-center gap-3">
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-success text-white" : "bg-ink-100 text-ink-400"}`}>{done ? "✓" : idx + 1}</span>
      <span className={`text-sm ${done ? "font-semibold text-ink-900" : "text-ink-400"}`}>{label}</span>
    </div>
  );

  const FLOW = ["CONFIRMED", "PREPARING", "READY", "RIDER_ASSIGNED", "PICKED_UP", "ON_THE_WAY", "DELIVERED"];
  const steps =
    placed.orderType === "DINE_IN"
      ? ["CONFIRMED", "PREPARING", "READY"]
      : placed.orderType === "TAKEAWAY"
        ? ["CONFIRMED", "PREPARING", "READY"]
        : FLOW;
  const idx = order ? steps.indexOf(order.status) : -1;

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-ink-100 bg-white p-8 text-center shadow-card">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50"><CheckCircle2 className="h-8 w-8 text-success" /></span>
      <h2 className="mt-4 font-display text-2xl font-bold text-ink-900">Order placed!</h2>
      <p className="mt-2 text-sm text-ink-500">
        Order <span className="font-mono font-bold text-brand-700">{placed.id}</span> of{" "}
        <span className="font-bold">{formatNepaliRupees(placed.total)}</span> · {placed.orderType} — live below.
      </p>

      <div className="mt-5 rounded-2xl border border-ink-100 bg-cream/60 p-4 text-left">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-500">Live status</p>
          {order && (
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusTone(order.status)}`}>
              {order.status}
            </span>
          )}
        </div>
        <div className="mt-3 space-y-3">
          {steps.map((label, i) => (
            <React.Fragment key={label}>{milestone(i, label.replace(/_/g, " "), idx >= i)}</React.Fragment>
          ))}
        </div>
        {order?.riderName && (
          <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
            🛵 {order.riderName} · ETA {order.deliveryEta ? new Date(order.deliveryEta).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "…"}
          </p>
        )}
        {order?.events?.length ? (
          <div className="mt-2 max-h-28 space-y-1 overflow-y-auto">
            {[...(order.events as { at: string; to: string; note?: string }[])].reverse().slice(0, 5).map((ev, i) => (
              <p key={i} className="text-[11px] text-ink-400">
                <span className="font-mono">{new Date(ev.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span> → <span className="font-semibold text-ink-600">{ev.to}</span> · {ev.note ?? ""}
              </p>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-ink-400">Waiting for the kitchen… (refresh happens every 5s)</p>
        )}
      </div>

      {order && !["DELIVERED", "CANCELLED", "FAILED", "REFUNDED"].includes(order.status) && (
        <Button variant="outline" size="sm" className="mt-4 w-full text-danger" disabled={cancelling} onClick={cancelOrder}>
          {cancelling ? "Cancelling…" : "Cancel this order"}
        </Button>
      )}

      <div className="mt-4 rounded-2xl border border-ink-100 bg-cream/60 p-4 text-left">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-500">Love it? Rate your order</p>
        <p className="mt-1 text-[11px] text-ink-400">Leave a review once your order is delivered — the restaurant can reply.</p>
        <div className="mt-4 flex flex-col gap-2">
          <Button href={`/track/${encodeURIComponent(placed.id)}`} size="sm">Track live with map &amp; ETA</Button>
          <Button href="/login?role=CUSTOMER" size="sm" variant="outline">Go to customer dashboard</Button>
          <Button variant="ghost" size="sm" onClick={onBrowse}>Browse more food</Button>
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