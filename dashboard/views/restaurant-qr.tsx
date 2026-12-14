"use client";

import * as React from "react";
import QRCode from "qrcode";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { Printer, Download, ExternalLink, Link2, UtensilsCrossed, Store, Phone, Package, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Rest {
  id: string;
  name: string;
  slug: string;
  cuisine: string;
  imageHue: string;
}

type QrChannel = "table" | "counter" | "takeaway" | "packaging" | "social";

interface ChannelMeta {
  id: QrChannel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  placed: string;
  orderType: string;
  hint: string;
}

const CHANNELS: ChannelMeta[] = [
  {
    id: "table",
    label: "Table",
    icon: UtensilsCrossed,
    placed: "One sticker per table so guests order, split and pay together without the waiter.",
    orderType: "DINE_IN",
    hint: "QR → group self-order → each friend picks their own food → everyone pays their own share.",
  },
  {
    id: "counter",
    label: "Counter",
    icon: Store,
    placed: "On the counter so walk-ins order while they wait in line.",
    orderType: "TAKEAWAY",
    hint: "QR → your menu → cart → collect & pay at the counter.",
  },
  {
    id: "takeaway",
    label: "Takeaway",
    icon: Phone,
    placed: "On the front door or pickup shelf for order-ahead customers.",
    orderType: "TAKEAWAY",
    hint: "QR → your menu → cart → skip the queue at pickup.",
  },
  {
    id: "packaging",
    label: "Packaging",
    icon: Package,
    placed: "Printed on bags & boxes so every delivery reorders direct from you.",
    orderType: "DELIVERY",
    hint: "QR → your menu → cart → delivered address → repeat.",
  },
  {
    id: "social",
    label: "Social media",
    icon: Share2,
    placed: "Shareable code for Instagram bio, posts and Facebook ads.",
    orderType: "DELIVERY",
    hint: "QR → your menu → cart → order from anywhere.",
  },
];

const TABLES = Array.from({ length: 20 }, (_, i) => i + 1);

export function QrOrderSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [rest, setRest] = React.useState<Rest | null>(null);
  const [channel, setChannel] = React.useState<QrChannel>("table");
  const [table, setTable] = React.useState(1);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const meta = CHANNELS.find((c) => c.id === channel)!;
  const target = channel === "table"
    ? `${baseUrl}/dinein?restaurantId=${rid}&table=${table}`
    : `${baseUrl}/qr?restaurantId=${rid}&mode=${channel}`;

  React.useEffect(() => {
    let alive = true;
    apiFetch<{ restaurants: Rest[] }>("market").then((d) => {
      if (!alive) return;
      setRest(d.restaurants.find((r) => r.id === rid) ?? null);
    });
    return () => {
      alive = false;
    };
  }, [rid]);

  React.useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, target, {
      width: 260,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#17130E", light: "#FFFFFF" },
    }).catch(() => push("Could not render QR code.", "error"));
  }, [target, push]);

  const downloadPng = async () => {
    try {
      const data = await QRCode.toDataURL(target, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
      const a = document.createElement("a");
      a.href = data;
      a.download = `${(rest?.name ?? "restaurant").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${channel}${channel === "table" ? `-table-${table}` : ""}-qr.png`;
      a.click();
      push("QR PNG downloaded.");
    } catch {
      push("Could not download QR.", "error");
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(target);
      push("QR link copied to clipboard.");
    } catch {
      push("Could not copy link.", "error");
    }
  };

  const buildSheetHtml = async (cells: { title: string; sub: string; data: string }[]) => {
    const name = rest?.name ?? "Restaurant";
    const inner = cells
      .map(
        (c) => `<div class="cell"><div class="name">${c.title}</div><div class="sub">${c.sub}</div><img src="${c.data}" alt="${c.title}" /><div class="sub">Scan to order</div></div>`,
      )
      .join("");
    return `<!doctype html><html><head><title>${name} · QR codes</title><style>
      body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;margin:0;padding:24px;background:#fff}
      h1{font-size:18px;margin:0 0 2px} p.note{font-size:11px;color:#6b7280;margin:0 0 16px}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
      .cell{border:2px solid #17130E;border-radius:12px;padding:12px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:220px}
      .cell img{width:120px;height:120px}
      .name{font-weight:700;font-size:12px;margin-bottom:2px} .sub{font-size:9px;color:#6b7280;margin-top:4px}
      @media print{body{padding:12px} .cell{break-inside:avoid}}
      </style></head><body>
      <h1>${name}</h1><p class="note">Foodailo QR ordering set · generated ${new Date().toLocaleString()}</p>
      <div class="grid">${inner}</div>
      <script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script></body></html>`;
  };

  const printSheet = async () => {
    try {
      const data = await QRCode.toDataURL(target, { width: 1024, margin: 2, errorCorrectionLevel: "M" });
      const html = await buildSheetHtml([
        { title: rest?.name ?? "Restaurant", sub: `${meta.label} · ${target.split("://")[1]}`, data },
      ]);
      const win = window.open("", "_blank");
      if (!win) {
        push("Pop-ups blocked — allow pop-ups to print.", "error");
        return;
      }
      win.document.write(html);
      win.document.close();
      push("Print sheet opened.");
    } catch {
      push("Could not build print sheet.", "error");
    }
  };

  const printAllTables = async () => {
    try {
      const cells: { title: string; sub: string; data: string }[] = [];
      for (const t of TABLES) {
        const url = `${baseUrl}/dinein?restaurantId=${rid}&table=${t}`;
        const data = await QRCode.toDataURL(url, { width: 512, margin: 2, errorCorrectionLevel: "M" });
        cells.push({ title: `Table ${t}`, sub: "Dine-in · pay at table", data });
      }
      const html = await buildSheetHtml(cells);
      const win = window.open("", "_blank");
      if (!win) {
        push("Pop-ups blocked — allow pop-ups to print.", "error");
        return;
      }
      win.document.write(html);
      win.document.close();
      push("All-table print sheet opened.");
    } catch {
      push("Could not build table sheet.", "error");
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">QR ordering</h2>
          <p className="mt-0.5 text-xs text-ink-400">
            Generate a scannable code for every touchpoint — table, counter, takeaway, packaging and social. One code for each channel.
          </p>
        </div>
        <Badge tone="brand"><Share2 className="h-3.5 w-3.5" /> 5 channels</Badge>
      </div>

      {/* Channel tabs */}
      <div className="mb-4 grid gap-2 sm:grid-cols-5">
        {CHANNELS.map((c) => {
          const Icon = c.icon;
          const active = channel === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setChannel(c.id)}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition",
                active ? "border-brand-600 bg-brand-600 text-white shadow-soft" : "border-ink-200 bg-white text-ink-700 hover:border-brand-300",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{c.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{meta.label} QR code</CardTitle>
            <CardDescription>{meta.placed}</CardDescription>
          </CardHeader>
          <CardContent>
            {channel === "table" && (
              <div className="mb-4 flex flex-wrap gap-2">
                {TABLES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTable(t)}
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl border text-sm font-bold transition-colors",
                      table === t ? "border-brand-600 bg-brand-600 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-300",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink-200 bg-cream/60 p-6">
              {rest ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <span className="text-xl">{categoryEmoji(rest.cuisine)}</span> {rest.name}
                  <span className={cn("rounded-lg px-2 py-0.5 text-xs", channel === "table" ? "bg-brand-50 text-brand-700" : "bg-ink-900 text-white")}>
                    {channel === "table" ? `Table ${table}` : meta.label}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-ink-400">Loading…</p>
              )}
              <canvas ref={canvasRef} className="rounded-xl bg-white p-2 shadow-card" />
              <p className="max-w-full break-all text-center text-xs text-ink-400">{target}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={downloadPng}><Download className="h-4 w-4" /> Download</Button>
                <Button size="sm" variant="outline" onClick={printSheet}><Printer className="h-4 w-4" /> Print</Button>
                {channel === "social" && (
                  <Button size="sm" variant="outline" onClick={copyLink}><Link2 className="h-4 w-4" /> Copy link</Button>
                )}
                <Button size="sm" variant="ghost" href={target} target="_blank"><ExternalLink className="h-4 w-4" /> Preview</Button>
              </div>
              {channel === "table" && (
                <Button size="sm" variant="outline" className="w-full" onClick={printAllTables}><Printer className="h-4 w-4" /> Print all {TABLES.length} table stickers</Button>
              )}
            </div>
            <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-xs text-brand-800">{meta.hint} Order type <code className="font-mono">{meta.orderType}</code> for this channel.</p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>The QR order flow</CardTitle>
              <CardDescription>Same frictionless journey on every channel</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Step n={1} title="Scan QR" body={channel === "table" ? `Camera opens <code>/dinein?restaurantId=…&table=…</code> — guests order themselves, add friends and split the bill.` : `Camera opens <code>Foodailo /qr?restaurantId=…</code> with this restaurant preloaded — no app or login.`} />
              <Step n={2} title="Restaurant menu" body={`Live menu grouped by category loads from <code>GET /api/market?restaurantId=</code> with prices and availability.`} />
              <Step n={3} title="Select food" body="Tap items to build the order — veg & favourites are tagged for quick scans." />
              <Step n={4} title="Customize" body="Add a note for the kitchen (less spicy, no onion…) in checkout." />
              <Step n={5} title="Cart" body="Review quantities and totals — service fee, GST and (for delivery) delivery fee are shown." />
              <Step n={6} title="Payment" body="Cash on delivery/at table or Foodailo Wallet online." />
              <Step n={7} title="Kitchen" body={`Order lands in your dashboard via <code>POST /api/orders</code> as <code>${channel === "table" ? "DINE_IN with the table number" : meta.orderType}</code> — the kitchen can start prepping.`} />
              <div className="flex items-center gap-2 pt-1 text-xs text-ink-400">
                <span className="inline-block h-px flex-1 bg-ink-100" />
                Scan → order → kitchen → repeat
                <span className="inline-block h-px flex-1 bg-ink-100" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Where to put each code</CardTitle>
              <CardDescription>Five touchpoints, one ordering flow</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {CHANNELS.map((c) => {
                const Icon = c.icon;
                return (
                  <div key={c.id} className="flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2.5">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", channel === c.id ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600")}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink-900">{c.label}</p>
                      <p className="truncate text-xs text-ink-400">{c.placed}</p>
                    </div>
                    <Badge tone={channel === c.id ? "brand" : "neutral"}>{c.orderType}</Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function Step({ n, title, body }: { n: number; title: string; body: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-900 text-xs font-bold text-white">{n}</span>
      <div>
        <p className="font-semibold text-ink-900">{title}</p>
        <p className="mt-0.5 text-ink-500">{body}</p>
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