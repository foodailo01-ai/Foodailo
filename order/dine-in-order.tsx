"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { apiFetch, readClientSession } from "@/lib/api/client";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { FoodImage } from "@/components/ui/food-image";
import { Field, Input, Select, Textarea } from "@/components/ui/forms";
import { useToast } from "@/components/ui/toast";
import { cn, formatNepaliRupees } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Minus,
  Plus,
  QrCode,
  Receipt,
  Share2,
  ShoppingBag,
  Split,
  Smartphone,
  Trash2,
  UtensilsCrossed,
  Users,
  X,
} from "lucide-react";

/* ----------------------------- types ----------------------------- */

interface Rest {
  id: string;
  name: string;
  tagline: string;
  cuisine: string;
  area: string;
  city: string;
  rating: number;
  reviewCount: number;
  minOrder: number;
  imageHue: string;
  verified: boolean;
}

interface MenuLine {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  categoryName: string;
  imageHue: string;
  emoji: string;
  available?: boolean;
}

interface Diner {
  id: string;
  name: string;
  phone: string;
}

interface CartLine {
  id: string;
  itemId: string;
  name: string;
  emoji: string;
  imageHue: string;
  qty: number;
  unitPrice: number;
  payerId: string;
}

interface Quote {
  total: number;
  itemSubtotal: number;
  serviceFee: number;
  tax: number;
  deliveryFee: number;
  minOrder: number;
}

interface SplitPart {
  id: string;
  name: string;
  phone?: string | null;
  amount: number;
  itemIndexes: number[];
  paid: boolean;
  paidAt?: string | null;
  method?: string | null;
}

interface SharedOrder {
  id: string;
  restaurantName: string;
  tableNo: number;
  status: string;
  statusLabel: string;
  paymentStatus: string;
  paymentMethod: string;
  total: number;
  itemSubtotal: number;
  tax: number;
  serviceFee: number;
  placedAt: string;
  note: string | null;
  items: { name: string; qty: number; lineTotal: number; variation: string | null }[];
  split: { mode: "equal" | "items"; parts: SplitPart[]; note?: string | null; createdAt: string; createdBy?: string | null } | null;
  events: { id: string; at: string; note?: string }[];
}

const PAY_METHODS = [
  { key: "CASH", label: "Cash at table", icon: "💵" },
  { key: "CARD", label: "Card", icon: "💳" },
  { key: "QR", label: "QR / Wallet", icon: "📱" },
  { key: "KHALTI", label: "Khalti", icon: "🟣" },
  { key: "ESEWA", label: "eSewa", icon: "🔵" },
  { key: "FONEPAY", label: "Fonepay", icon: "🟢" },
];

function shortRef(id: string) {
  const tail = id.replace(/\D/g, "").slice(-4) || id.slice(-4);
  return `#FD${tail}`;
}

function Step({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{n}</span>
      <div>
        <p className="text-sm font-bold text-ink-900">{title}</p>
        <p className="text-xs leading-relaxed text-ink-500">{body}</p>
      </div>
    </div>
  );
}

/* --------------------------- entry point -------------------------- */

export function DineInOrder() {
  const params = useSearchParams();
  const orderId = params.get("order") ?? "";
  const rid = params.get("restaurantId") ?? "";
  const table = Math.max(1, Number(params.get("table")) || 1);
  return orderId ? <JoinTableView orderId={orderId} /> : <HostView rid={rid} table={table} />;
}

/* ------------------------ host / table order ---------------------- */

function HostView({ rid, table }: { rid: string; table: number }) {
  const { push } = useToast();
  const [rest, setRest] = React.useState<Rest | null>(null);
  const [menu, setMenu] = React.useState<MenuLine[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [cart, setCart] = React.useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = React.useState(false);
  const [diners, setDiners] = React.useState<Diner[]>([
    { id: "host", name: "", phone: "" },
    { id: "friend-1", name: "", phone: "" },
  ]);
  const [mode, setMode] = React.useState<"equal" | "items">("equal");
  const [note, setNote] = React.useState("");
  const [quote, setQuote] = React.useState<Quote | null>(null);
  const [placing, setPlacing] = React.useState(false);
  const [placed, setPlaced] = React.useState<{ id: string; total: number; guests: number } | null>(null);
  const [shareUrl, setShareUrl] = React.useState("");

  React.useEffect(() => {
    const session = readClientSession();
    if (session?.name || session?.phone) {
      setDiners((list) => list.map((d, i) => (i === 0 ? { ...d, name: d.name || session.name || "", phone: d.phone || session.phone || "" } : d)));
    }
  }, []);

  React.useEffect(() => {
    if (!rid) {
      setLoading(false);
      return;
    }
    let alive = true;
    apiFetch<{ restaurants: Rest[]; featured: MenuLine[] }>(`market?restaurantId=${rid}`)
      .then((d) => {
        if (!alive) return;
        setRest(d.restaurants.find((r) => r.id === rid) ?? null);
        setMenu((d.featured ?? []).filter((m) => m.available !== false));
      })
      .catch((e) => alive && push(e instanceof Error ? e.message : "Could not load the menu.", "error"))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [rid, push]);

  const subtotal = cart.reduce((a, l) => a + l.qty * l.unitPrice, 0);

  React.useEffect(() => {
    if (!rest || !cart.length) { setQuote(null); return; }
    let alive = true;
    apiFetch<Quote>("orders/quote", {
      method: "POST",
      body: JSON.stringify({
        restaurantId: rest.id,
        orderType: "DINE_IN",
        tableNo: table,
        items: cart.map((l) => ({ itemId: l.itemId, name: l.name, qty: l.qty, unitPrice: l.unitPrice })),
      }),
    })
      .then((d) => alive && setQuote(d))
      .catch(() => alive && setQuote(null));
    return () => { alive = false; };
  }, [rest, cart, table]);

  const total = quote?.total ?? subtotal;
  const guests = React.useMemo(() => diners.filter((d) => d.name.trim()), [diners]);
  const preview = React.useMemo(() => {
    if (guests.length < 2 || total <= 0) return [];
    const n = guests.length;
    if (mode === "equal") {
      const each = Math.floor(total / n);
      const remainder = total - each * n;
      return guests.map((g, i) => ({ ...g, amount: each + (i < remainder ? 1 : 0), items: [] as string[] }));
    }
    const subs = guests.map(() => 0);
    const lines = guests.map(() => [] as string[]);
    cart.forEach((l) => {
      const idx = Math.max(0, guests.findIndex((g) => g.id === l.payerId));
      subs[idx] += l.qty * l.unitPrice;
      lines[idx].push(`${l.name} ×${l.qty}`);
    });
    const subTotal = subs.reduce((a, b) => a + b, 0) || 1;
    const amounts = subs.map((s) => Math.round((total * s) / subTotal));
    amounts[n - 1] = Math.max(0, amounts[n - 1] + (total - amounts.reduce((a, b) => a + b, 0)));
    return guests.map((g, i) => ({ ...g, amount: amounts[i], items: lines[i] }));
  }, [guests, cart, total, mode]);

  const addItem = (m: MenuLine) => setCart((c) => {
    const existing = c.find((l) => l.itemId === m.id);
    if (existing) return c.map((l) => (l.itemId === m.id ? { ...l, qty: l.qty + 1 } : l));
    return [...c, { id: `${m.id}-${Date.now()}`, itemId: m.id, name: m.name, emoji: m.emoji, imageHue: m.imageHue, qty: 1, unitPrice: m.basePrice, payerId: "host" }];
  });
  const setQty = (id: string, delta: number) => setCart((c) => c.map((l) => (l.id === id ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0));
  const setPayer = (id: string, payerId: string) => setCart((c) => c.map((l) => (l.id === id ? { ...l, payerId } : l)));
  const updateDiner = (id: string, patch: Partial<Diner>) => setDiners((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const addDiner = () => setDiners((list) => [...list, { id: `friend-${Date.now()}`, name: "", phone: "" }]);
  const removeDiner = (id: string) => {
    setDiners((list) => list.filter((d) => d.id !== id));
    setCart((c) => c.map((l) => (l.payerId === id ? { ...l, payerId: "host" } : l)));
  };

  const place = async () => {
    if (!rest) return;
    const host = diners[0];
    if (!host.name.trim() || !host.phone.trim()) return push("Add your name and phone so the restaurant can reach you.", "error");
    if (!cart.length) return push("Add at least one item to the table order.", "error");
    if (rest.minOrder && subtotal < rest.minOrder) return push(`This restaurant has a ${formatNepaliRupees(rest.minOrder)} minimum order.`, "error");
    if (guests.length < 2) return push("Add at least one friend so you can split the bill together.", "error");
    if (mode === "items" && guests.some((g) => !cart.some((l) => l.payerId === g.id)))
      return push("Give everyone at least one food item, or switch to an equal split.", "error");

    setPlacing(true);
    try {
      const session = readClientSession();
      const created = await apiFetch<{ order: { id: string }; total: number }>("orders", {
        method: "POST",
        body: JSON.stringify({
          restaurantId: rest.id,
          customerName: host.name.trim(),
          customerPhone: host.phone.trim(),
          customerId: session?.id ?? "u_cust1",
          orderType: "DINE_IN",
          tableNo: table,
          note: note.trim() || `Dine-in table ${table} · group order for ${guests.length} guests`,
          items: cart.map((l) => ({ itemId: l.itemId, name: l.name, qty: l.qty, unitPrice: l.unitPrice })),
        }),
      });
      let splitOk = true;
      try {
        await apiFetch("dinein/split", {
          method: "POST",
          body: JSON.stringify({
            orderId: created.order.id,
            mode,
            partners: guests.map((g) => ({ name: g.name.trim(), phone: g.phone.trim() || undefined })),
            assignments: mode === "items" ? cart.map((l) => Math.max(0, guests.findIndex((g) => g.id === l.payerId))) : undefined,
            note: note.trim() || undefined,
            hostName: host.name.trim(),
          }),
        });
      } catch {
        splitOk = false;
      }
      const url = `${window.location.origin}/dinein?order=${created.order.id}`;
      setShareUrl(url);
      setPlaced({ id: created.order.id, total: created.total, guests: guests.length });
      window.history.replaceState({}, "", `/dinein?order=${created.order.id}`);
      push(
        splitOk
          ? `Table ${table} order sent to the kitchen — ${guests.length} friends can now pay their share.`
          : `Order placed. Share setup failed — the table bill can still be paid in full.`,
        splitOk ? "success" : "info",
      );
    } catch (e) {
      push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Could not place the order.", "error");
    } finally {
      setPlacing(false);
    }
  };

  if (!rid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <div className="w-full max-w-sm rounded-3xl border border-ink-100 bg-white p-9 text-center shadow-card">
          <QrCode className="mx-auto h-11 w-11 text-brand-600" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink-900">Scan the QR on your table</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-500">
            Open the table link from the restaurant to order food yourself and split the bill with friends.
          </p>
          <Button className="mt-5 w-full" href="/order">Browse restaurants instead</Button>
        </div>
      </div>
    );
  }

  if (placed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-10">
        <div className="w-full max-w-lg rounded-3xl border border-ink-100 bg-white p-8 shadow-card">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50"><CheckCircle2 className="h-8 w-8 text-success" /></span>
          <h1 className="mt-4 text-center font-display text-2xl font-bold text-ink-900">Table {table} order is in the kitchen</h1>
          <p className="mt-2 text-center text-sm text-ink-500">
            <span className="font-mono font-bold text-brand-700">{shortRef(placed.id)}</span> · {formatNepaliRupees(placed.total)} · {placed.guests} friends on the bill
          </p>
          <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Step 2 · share this link with your table</p>
            <p className="mt-2 break-all rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-ink-600">{shareUrl}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={async () => {
                try { await navigator.clipboard.writeText(shareUrl); push("Table link copied — send it to your friends."); }
                catch { push("Could not copy the link automatically — select and copy it above.", "error"); }
              }}><Copy className="h-3.5 w-3.5" /> Copy link</Button>
              <Button size="sm" variant="outline" href={`/dinein?order=${placed.id}`}>Open table bill</Button>
            </div>
            <p className="mt-3 text-[11px] text-ink-500">Each friend opens the link, picks their name, and pays only their own share. The order is marked paid when everyone has paid.</p>
          </div>
          <Button className="mt-4 w-full" variant="ghost" href={`/qr?restaurantId=${rid}&table=${table}`}><ArrowLeft className="h-4 w-4" /> Back to simple QR ordering</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream pb-36">
      <div className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
        <div className="container-x flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-display text-lg font-bold text-ink-900">Dine-in <span className="text-gradient">together</span></span>
            <span className="hidden text-xs text-ink-400 sm:block">Order · split · pay</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-700"><UtensilsCrossed className="h-3.5 w-3.5" /> Table {table}</span>
            <button onClick={() => setCartOpen(true)} className="relative inline-flex h-10 items-center gap-2 rounded-xl bg-ink-900 px-4 text-sm font-semibold text-white hover:bg-ink-800">
              <ShoppingBag className="h-4 w-4" /> Cart
              {cart.length > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold">{cart.reduce((a, l) => a + l.qty, 0)}</span>}
            </button>
          </div>
        </div>
      </div>

      <div className="container-x space-y-5 pt-6">
        {loading ? (
          <div className="space-y-4"><div className="h-44 animate-pulse rounded-2xl bg-ink-100" /><div className="grid gap-4 sm:grid-cols-2">{[1, 2, 3, 4].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-ink-100" />)}</div></div>
        ) : !rest ? (
          <div className="rounded-2xl border border-dashed border-ink-200 bg-white py-16 text-center">
            <UtensilsCrossed className="mx-auto h-10 w-10 text-ink-300" />
            <p className="mt-3 font-display text-lg font-bold text-ink-900">Restaurant not found</p>
            <p className="mt-1 text-sm text-ink-500">The table QR may be outdated. Ask the staff for a fresh code.</p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
              <div className="relative">
                <FoodImage hue={rest.imageHue} emoji="🍽️" label={rest.name} className="h-36" ratio="aspect-auto" />
                <span className="absolute left-4 top-4 rounded-full bg-ink-900/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">Table {table} · self-order</span>
              </div>
              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold text-ink-900">{rest.name}</h1>
                  {rest.verified && <Badge tone="brand">✓ Verified</Badge>}
                </div>
                <p className="mt-1 text-sm text-ink-500">{rest.tagline}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Step n={1} title="Pick your food" body="Everyone adds what they want. Choose who is paying for each item." />
                  <Step n={2} title="Send to kitchen" body="One table order goes to the kitchen with your table number." />
                  <Step n={3} title="Pay your share" body="Share the link — each friend pays their own part at the table." />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900"><Users className="h-5 w-5 text-brand-600" /> Who is at this table?</h2>
                  <p className="mt-0.5 text-xs text-ink-500">Add each friend. Everyone here gets their own share of the bill.</p>
                </div>
                <Button size="sm" variant="outline" onClick={addDiner}><Plus className="h-3.5 w-3.5" /> Add friend</Button>
              </div>
              <div className="mt-4 space-y-2">
                {diners.map((d, i) => (
                  <div key={d.id} className="flex flex-wrap items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">{i === 0 ? "👑" : i}</span>
                    <Input
                      value={d.name}
                      onChange={(e) => updateDiner(d.id, { name: e.target.value })}
                      placeholder={i === 0 ? "Your name (host)" : `Friend ${i} name`}
                      aria-label={i === 0 ? "Host name" : `Friend ${i} name`}
                      className="h-9 min-w-0 flex-1 py-1.5"
                    />
                    <Input
                      value={d.phone}
                      onChange={(e) => updateDiner(d.id, { phone: e.target.value })}
                      placeholder="Phone (optional)"
                      aria-label={i === 0 ? "Host phone" : `Friend ${i} phone`}
                      className="h-9 w-40 py-1.5"
                    />
                    {i > 0 && (
                      <button onClick={() => removeDiner(d.id)} aria-label={`Remove ${d.name || `friend ${i}`}`} className="rounded-lg p-2 text-ink-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-ink-100 p-1">
                {(["equal", "items"] as const).map((m) => (
                  <button key={m} onClick={() => setMode(m)} className={cn("rounded-lg px-3 py-2 text-xs font-bold transition", mode === m ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-800")}>
                    {m === "equal" ? "Split equally" : "Each pays for own food"}
                  </button>
                ))}
              </div>
              <Field label="Note for the kitchen (optional)">
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Less spicy, no onion, birthday table…" />
              </Field>
            </div>

            {Array.from(new Set(menu.map((m) => m.categoryName))).map((category) => (
              <div key={category}>
                <h2 className="mb-3 font-display text-lg font-bold text-ink-900">{category}</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {menu.filter((m) => m.categoryName === category).map((m) => {
                    const inCart = cart.find((l) => l.itemId === m.id);
                    return (
                      <div key={m.id} className="flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 shadow-card">
                        <FoodImage hue={m.imageHue} emoji={m.emoji} className="h-16 w-16 shrink-0 rounded-xl" ratio="aspect-square" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink-900">{m.name}</p>
                          <p className="truncate text-xs text-ink-400">{m.description}</p>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-ink-900">{formatNepaliRupees(m.basePrice)}</span>
                            {inCart ? (
                              <div className="flex items-center gap-1.5">
                                <button onClick={() => setQty(inCart.id, -1)} aria-label={`Remove one ${m.name}`} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600 hover:bg-ink-200"><Minus className="h-3.5 w-3.5" /></button>
                                <span className="w-5 text-center text-sm font-bold">{inCart.qty}</span>
                                <button onClick={() => setQty(inCart.id, 1)} aria-label={`Add one ${m.name}`} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-700"><Plus className="h-3.5 w-3.5" /></button>
                              </div>
                            ) : (
                              <button onClick={() => addItem(m)} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700">ADD +</button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {cart.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
          <button onClick={() => setCartOpen(true)} className="mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-full bg-ink-900 px-5 py-3.5 font-semibold text-white shadow-2xl hover:bg-ink-800">
            <span className="flex items-center gap-2"><ShoppingBag className="h-5 w-5 text-brand-400" /> {cart.reduce((a, l) => a + l.qty, 0)} items</span>
            <span className="rounded-full bg-brand-600 px-3 py-1 text-xs">Review & split · {formatNepaliRupees(total)}</span>
          </button>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4">
              <h3 className="font-display text-lg font-bold text-ink-900">Table {table} cart</h3>
              <button onClick={() => setCartOpen(false)} aria-label="Close cart" className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {cart.map((l) => (
                <div key={l.id} className="rounded-xl border border-ink-100 p-3">
                  <div className="flex items-center gap-3">
                    <FoodImage hue={l.imageHue} emoji={l.emoji} className="h-11 w-11 shrink-0 rounded-lg" ratio="aspect-square" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-900">{l.name}</p>
                      <p className="text-xs text-ink-400">{formatNepaliRupees(l.unitPrice)} each</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => setQty(l.id, -1)} aria-label={`Remove one ${l.name}`} className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-100 text-ink-600"><Minus className="h-3.5 w-3.5" /></button>
                      <span className="w-5 text-center text-sm font-bold">{l.qty}</span>
                      <button onClick={() => setQty(l.id, 1)} aria-label={`Add one ${l.name}`} className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white"><Plus className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-ink-400">Paid by</span>
                    <select
                      value={l.payerId}
                      onChange={(e) => setPayer(l.id, e.target.value)}
                      aria-label={`Who pays for ${l.name}`}
                      className="h-8 flex-1 rounded-lg border border-ink-200 bg-white px-2 text-xs font-semibold text-ink-800"
                    >
                      {guests.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                      {!guests.some((g) => g.id === l.payerId) && <option value={l.payerId}>Host</option>}
                    </select>
                    <span className="text-xs font-bold text-ink-900">{formatNepaliRupees(l.qty * l.unitPrice)}</span>
                  </div>
                </div>
              ))}

              {preview.length > 0 && (
                <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-brand-700"><Split className="h-3.5 w-3.5" /> {mode === "equal" ? "Equal shares" : "Each pays for own food"}</p>
                  <div className="space-y-1.5">
                    {preview.map((p) => (
                      <div key={p.id} className="flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0"><p className="font-semibold text-ink-900">{p.name}</p><p className="truncate text-[11px] text-ink-400">{mode === "equal" ? "Equal share" : p.items.join(", ") || "No items yet"}</p></div>
                        <span className="shrink-0 font-bold text-ink-900">{formatNepaliRupees(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between border-t border-brand-200/60 pt-2 text-sm font-bold text-ink-900"><span>Total</span><span>{formatNepaliRupees(preview.reduce((a, p) => a + p.amount, 0))}</span></div>
                </div>
              )}
            </div>
            <div className="border-t border-ink-100 px-5 py-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-500"><span>Subtotal</span><span>{formatNepaliRupees(quote?.itemSubtotal ?? subtotal)}</span></div>
                <div className="flex justify-between text-ink-500"><span>Service fee</span><span>{formatNepaliRupees(quote?.serviceFee ?? 0)}</span></div>
                <div className="flex justify-between text-ink-500"><span>GST</span><span>{formatNepaliRupees(quote?.tax ?? 0)}</span></div>
                <div className="flex justify-between pt-1 text-base font-bold text-ink-900"><span>Table total</span><span>{formatNepaliRupees(total)}</span></div>
              </div>
              <Button className="mt-4 w-full" disabled={placing} onClick={place}>{placing ? "Sending to kitchen…" : `Send table order · ${formatNepaliRupees(total)}`}</Button>
              <p className="mt-2 text-center text-[11px] text-ink-400">Demo only — no real payment is charged. Shares are recorded on the order.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ----------------------- join / pay your share -------------------- */

function JoinTableView({ orderId }: { orderId: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<{ order: SharedOrder; restaurant: { name: string; area: string; city: string; imageHue: string } | null } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [payerId, setPayerId] = React.useState("");
  const [method, setMethod] = React.useState("CASH");
  const [paying, setPaying] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const d = await apiFetch<{ order: SharedOrder; restaurant: { name: string; area: string; city: string; imageHue: string } | null }>(`dinein/order?id=${encodeURIComponent(orderId)}`);
      setData(d);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Could not load this table bill.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  React.useEffect(() => { void load(); }, [load]);

  const parts = data?.order.split?.parts ?? [];
  const settled = data ? (parts.length ? parts.every((p) => p.paid) : data.order.paymentStatus === "PAID") : false;
  React.useEffect(() => {
    if (loading || error || settled || parts.length === 0) return;
    const timer = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(timer);
  }, [loading, error, settled, parts.length, load]);

  React.useEffect(() => {
    if (!payerId && parts.length) {
      const next = parts.find((p) => !p.paid);
      if (next) setPayerId(next.id);
    }
  }, [parts, payerId]);

  const selected = parts.find((p) => p.id === payerId) ?? parts.find((p) => !p.paid) ?? null;
  const paidCount = parts.filter((p) => p.paid).length;
  const collected = parts.filter((p) => p.paid).reduce((a, p) => a + p.amount, 0);

  const pay = async () => {
    if (!data) return;
    if (!parts.length && !window.confirm(`Pay the full table bill of ${formatNepaliRupees(data.order.total)}?`)) return;
    setPaying(true);
    try {
      const d = await apiFetch<{ settled: boolean; amount?: number; wholeBill?: boolean }>("dinein/pay", {
        method: "POST",
        body: JSON.stringify({ orderId, partId: selected?.id, method }),
      });
      push(d.settled ? "Table bill settled in full — thank you!" : `${selected?.name ?? "Share"} paid — ${formatNepaliRupees(d.amount ?? 0)} recorded.`, "success");
      await load();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not record this payment.", "error");
    } finally {
      setPaying(false);
    }
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); push("Table link copied — send it to your friends."); }
    catch { push("Could not copy automatically — copy the address from your browser.", "error"); }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-cream"><div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-200 border-t-brand-700" /></div>;

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <div className="w-full max-w-sm rounded-3xl border border-ink-100 bg-white p-9 text-center shadow-card">
          <Receipt className="mx-auto h-10 w-10 text-ink-300" />
          <h1 className="mt-4 font-display text-xl font-bold text-ink-900">Table bill not available</h1>
          <p className="mt-2 text-sm text-ink-500">{error || "This link may have expired."}</p>
          <Button className="mt-5 w-full" href="/dinein">Start a new table order</Button>
        </div>
      </div>
    );
  }

  const o = data.order;
  return (
    <div className="min-h-screen bg-cream pb-12">
      <div className="sticky top-0 z-30 border-b border-ink-100 bg-white/90 backdrop-blur">
        <div className="container-x flex h-16 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="icon" href="/dinein" aria-label="Back to dine-in"><ArrowLeft className="h-5 w-5" /></Button>
            <div className="min-w-0"><p className="truncate font-display text-base font-bold text-ink-900">{data.restaurant?.name ?? o.restaurantName}</p><p className="text-[11px] text-ink-400">Shared table bill · {shortRef(o.id)}</p></div>
          </div>
          <span className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-700"><UtensilsCrossed className="h-3.5 w-3.5" /> Table {o.tableNo}</span>
        </div>
      </div>

      <div className="container-x max-w-2xl space-y-4 pt-6">
        <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-bold text-ink-900">Table {o.tableNo} bill</h1>
                <Badge tone={settled ? "success" : "warning"}>{settled ? "Settled" : "Awaiting shares"}</Badge>
                <Badge tone="info">{o.statusLabel}</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-500">Placed {new Date(o.placedAt).toLocaleString("en-GB")} · {o.items.reduce((a, i) => a + i.qty, 0)} food items</p>
            </div>
            <div className="text-right"><p className="text-2xl font-bold text-ink-900">{formatNepaliRupees(o.total)}</p><p className="text-[11px] text-ink-400">including tax & fees</p></div>
          </div>
          {parts.length > 0 && (
            <div className="border-t border-ink-100 px-5 py-3">
              <div className="mb-1.5 flex justify-between text-xs font-semibold text-ink-500"><span>{paidCount} of {parts.length} friends paid</span><span>{formatNepaliRupees(collected)} collected</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(paidCount / parts.length) * 100}%` }} /></div>
            </div>
          )}
        </div>

        {settled ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="mt-3 font-display text-xl font-bold text-ink-900">Everyone paid — bill settled!</h2>
            <p className="mt-1 text-sm text-ink-600">{formatNepaliRupees(o.total)} for table {o.tableNo} is recorded as paid.</p>
            <div className="mt-4 flex justify-center gap-2"><Button size="sm" onClick={copyLink}><Share2 className="h-3.5 w-3.5" /> Share receipt link</Button><Button size="sm" variant="outline" href="/dinein">Order again</Button></div>
          </div>
        ) : parts.length ? (
          <div className="rounded-2xl border border-brand-100 bg-white p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900"><CreditCard className="h-5 w-5 text-brand-600" /> Pay your share</h2>
            <p className="mt-0.5 text-xs text-ink-500">Pick your name, choose how you want to pay, and confirm. No real money is charged in this demo.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="I am">
                <Select value={payerId} onChange={(e) => setPayerId(e.target.value)} aria-label="Your name on the bill">
                  {parts.filter((p) => !p.paid).map((p) => <option key={p.id} value={p.id}>{p.name} · {formatNepaliRupees(p.amount)}</option>)}
                  {!parts.some((p) => !p.paid) && <option value="">Everyone has paid</option>}
                </Select>
              </Field>
              <Field label="Payment method">
                <Select value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Payment method">
                  {PAY_METHODS.map((m) => <option key={m.key} value={m.key}>{m.icon} {m.label}</option>)}
                </Select>
              </Field>
            </div>
            <Button className="mt-4 w-full" variant="success" disabled={paying || !selected} onClick={pay}>
              {paying ? "Recording payment…" : `Pay my share · ${formatNepaliRupees(selected?.amount ?? 0)}`}
            </Button>
            <p className="mt-2 text-center text-[11px] text-ink-400">{o.split?.mode === "equal" ? "Divided equally among everyone at the table." : "Each person pays for the food they chose, with tax and fees shared fairly."}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-brand-100 bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-bold text-ink-900">Pay the table bill</h2>
            <p className="mt-1 text-xs text-ink-500">This order has no friend split. You can settle the full amount here.</p>
            <div className="mt-4 max-w-xs"><Field label="Payment method"><Select value={method} onChange={(e) => setMethod(e.target.value)}>{PAY_METHODS.map((m) => <option key={m.key} value={m.key}>{m.icon} {m.label}</option>)}</Select></Field></div>
            <Button className="mt-4" variant="success" disabled={paying} onClick={pay}>{paying ? "Recording…" : `Pay full bill · ${formatNepaliRupees(o.total)}`}</Button>
          </div>
        )}

        <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
          <h2 className="font-display text-lg font-bold text-ink-900">Food at this table</h2>
          <div className="mt-3 divide-y divide-ink-100">
            {o.items.map((it, i) => (
              <div key={`${it.name}-${i}`} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate text-ink-700">{it.name} <span className="text-ink-400">×{it.qty}</span>{it.variation ? <span className="text-ink-400"> · {it.variation}</span> : null}</span>
                <span className="shrink-0 font-semibold text-ink-900">{formatNepaliRupees(it.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 space-y-1 border-t border-ink-200 pt-2 text-sm">
            <div className="flex justify-between text-ink-500"><span>Subtotal</span><span>{formatNepaliRupees(o.itemSubtotal)}</span></div>
            <div className="flex justify-between text-ink-500"><span>Service fee</span><span>{formatNepaliRupees(o.serviceFee)}</span></div>
            <div className="flex justify-between text-ink-500"><span>GST</span><span>{formatNepaliRupees(o.tax)}</span></div>
            <div className="flex justify-between font-bold text-ink-900"><span>Total</span><span>{formatNepaliRupees(o.total)}</span></div>
          </div>
        </div>

        {parts.length > 0 && (
          <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-900"><Users className="h-5 w-5 text-brand-600" /> Friends on this bill</h2>
            <div className="mt-3 space-y-2">
              {parts.map((p) => (
                <div key={p.id} className={cn("rounded-xl border p-3", p.paid ? "border-emerald-200 bg-emerald-50/50" : "border-amber-200 bg-amber-50/40")}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-bold text-ink-900">{p.name}</p><Badge tone={p.paid ? "success" : "warning"}>{p.paid ? `Paid${p.method ? ` · ${p.method}` : ""}` : "Awaiting payment"}</Badge></div>
                      <p className="mt-0.5 text-[11px] text-ink-500">{p.phone ? `${p.phone} · ` : ""}{p.itemIndexes.length ? o.items.filter((_, i) => p.itemIndexes.includes(i)).map((it) => `${it.name} ×${it.qty}`).join(", ") : "Equal share"}</p>
                    </div>
                    <p className="text-lg font-bold text-ink-900">{formatNepaliRupees(p.amount)}</p>
                  </div>
                  {p.paidAt && <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-700"><Clock className="h-3 w-3" /> Paid at {new Date(p.paidAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {o.note && <p className="rounded-xl border border-dashed border-ink-200 bg-white px-4 py-3 text-xs text-ink-500">Note: {o.note}</p>}
        <p className="text-center text-[11px] text-ink-400">Demo only — shares are recorded on the order; no real card, wallet or bank transfer happens.</p>
      </div>
    </div>
  );
}
