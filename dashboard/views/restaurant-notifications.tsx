"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { NOTIFICATION_TYPES, type NotificationChannel } from "@/lib/types";
import { timeAgo, cn } from "@/lib/utils";
import {
  Bell, Smartphone, Mail, MessageSquare, MessageCircle, CheckCheck, Filter, Save, Send, Inbox,
} from "lucide-react";

type Channel = NotificationChannel;

const CHANNELS: { key: Channel; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "IN_APP", label: "In-app", icon: Bell },
  { key: "PUSH", label: "Push", icon: Smartphone },
  { key: "EMAIL", label: "Email", icon: Mail },
  { key: "SMS", label: "SMS", icon: MessageSquare },
  { key: "WHATSAPP", label: "WhatsApp", icon: MessageCircle },
];

const TYPE_TONE: Record<string, string> = {
  new_order: "bg-brand-50 text-brand-700",
  order_cancelled: "bg-red-50 text-red-600",
  payment: "bg-emerald-50 text-emerald-700",
  settlement: "bg-sky-50 text-sky-700",
  low_stock: "bg-amber-50 text-amber-700",
  price_increase: "bg-orange-50 text-orange-700",
  review: "bg-yellow-50 text-yellow-700",
  promotion_ending: "bg-purple-50 text-purple-700",
  staff_issue: "bg-rose-50 text-rose-700",
  insight: "bg-indigo-50 text-indigo-700",
};

interface FeedItem {
  id: string;
  title: string;
  body: string;
  read: boolean;
  at: string;
  link: string | null;
  deliveredChannels: Channel[];
  typeMeta: { key: string; label: string; emoji: string };
}

interface PrefsResponse {
  types: { key: string; label: string; desc: string; emoji: string }[];
  channels: Channel[];
  prefs: Record<string, Record<Channel, boolean>>;
}

const ALL_ON: Record<Channel, boolean> = { IN_APP: true, PUSH: true, EMAIL: true, SMS: true, WHATSAPP: true };

export function NotificationsCenterSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [feed, setFeed] = React.useState<FeedItem[]>([]);
  const [unread, setUnread] = React.useState(0);
  const [types] = React.useState(NOTIFICATION_TYPES);
  const [prefs, setPrefs] = React.useState<Record<string, Record<Channel, boolean>>>({});
  const [filter, setFilter] = React.useState<string>("all");
  const [loading, setLoading] = React.useState(true);
  const [previewType, setPreviewType] = React.useState<string>("new_order");

  const loadFeed = React.useCallback(() => {
    apiFetch<{ notifications: FeedItem[]; unread: number }>(`restaurant/notifications?restaurantId=${rid}`)
      .then((d) => {
        setFeed(d.notifications ?? []);
        setUnread(d.unread ?? 0);
        setLoading(false);
      })
      .catch(() => {
        setFeed([]);
        setLoading(false);
      });
  }, [rid]);

  React.useEffect(() => {
    loadFeed();
    apiFetch<PrefsResponse>(`restaurant/notifications/preferences?restaurantId=${rid}`)
      .then((d) => {
        setPrefs(d.prefs ?? {});
        const first = Object.keys(d.prefs ?? {})[0];
        if (first) setPreviewType(first);
      })
      .catch(() => setPrefs({}));
    const onRefresh = () => loadFeed();
    window.addEventListener("foodailo:refresh", onRefresh);
    return () => window.removeEventListener("foodailo:refresh", onRefresh);
  }, [loadFeed, rid]);

  const visible = filter === "all" ? feed : feed.filter((n) => n.typeMeta.key === filter);

  const markRead = async (id: string) => {
    await apiFetch("notifications/read", { method: "POST", body: JSON.stringify({ ids: [id] }) }).catch(() => ({}));
    loadFeed();
  };
  const markAllRead = async () => {
    const ids = visible.filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    await apiFetch("notifications/read", { method: "POST", body: JSON.stringify({ ids }) }).catch(() => ({}));
    loadFeed();
    push("Marked as read.");
  };

  const toggle = (typeKey: string, ch: Channel) => {
    setPrefs((p) => {
      const row = p[typeKey] ?? { ...ALL_ON };
      return { ...p, [typeKey]: { ...row, [ch]: !row[ch] } };
    });
  };

  const savePrefs = async () => {
    try {
      await apiFetch("restaurant/notifications/preferences/update", { method: "POST", body: JSON.stringify({ restaurantId: rid, rows: prefs }) });
      push("Notification preferences saved.");
      window.dispatchEvent(new Event("foodailo:refresh"));
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not save preferences.", "error");
    }
  };

  const channelCounts = React.useMemo(() => {
    const counts: Record<Channel, number> = { IN_APP: 0, PUSH: 0, EMAIL: 0, SMS: 0, WHATSAPP: 0 };
    for (const n of feed) for (const c of n.deliveredChannels) counts[c] += 1;
    return counts;
  }, [feed]);

  const previewRow = prefs[previewType] ?? { ...ALL_ON };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Notification center</h2>
          <p className="mt-0.5 text-xs text-ink-400">
            Every event, delivered on the right channel — in-app, push, email, SMS and WhatsApp-ready.
          </p>
        </div>
        <Badge tone="brand"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp-ready architecture</Badge>
      </div>

      {/* Summary cards */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Unread" value={String(unread)} sub={feed.length === 0 ? "no notifications yet" : `${feed.length} total in this workspace`} />
        <SummaryCard label="Live alerts" value={String(Object.entries(prefs).filter(([, row]) => row.PUSH).length)} sub="push channel enabled" />
        <SummaryCard label="Email digest" value={String(Object.entries(prefs).filter(([, row]) => row.EMAIL).length)} sub="types send a copy to inbox" />
        <SummaryCard
          label="WhatsApp reach"
          value={String(Object.entries(prefs).filter(([, row]) => row.WHATSAPP).length)}
          sub="order ops, reviews & staff alerts"
          accent
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Feed */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Notification feed</CardTitle>
                <CardDescription>Latest events for this workspace</CardDescription>
              </div>
              {unread > 0 && (
                <button onClick={markAllRead} className="flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800">
                  <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <FilterChip active={filter === "all"} onClick={() => setFilter("all")} label={`All ${feed.length}`} />
              {types.map((t) => (
                <FilterChip
                  key={t.key}
                  active={filter === t.key}
                  onClick={() => setFilter(t.key)}
                  label={`${t.emoji} ${t.label} ${feed.filter((n) => n.typeMeta.key === t.key).length}`}
                />
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {loading && <p className="p-6 text-center text-sm text-ink-400">Loading notifications…</p>}
            {!loading && visible.length === 0 && (
              <div className="flex flex-col items-center gap-2 p-10 text-center">
                <Inbox className="h-8 w-8 text-ink-200" />
                <p className="text-sm text-ink-400">No notifications of this type.</p>
              </div>
            )}
            {visible.map((n) => (
              <div
                key={n.id}
                className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3", n.read ? "border-ink-100 bg-white" : "border-brand-200 bg-brand-50/50")}
              >
                <span className={cn("mt-px flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg", TYPE_TONE[n.typeMeta.key] ?? "bg-ink-100")}>
                  {n.typeMeta.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-ink-900">{n.title}</p>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-500">{n.body}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-bold", TYPE_TONE[n.typeMeta.key] ?? "bg-ink-100 text-ink-500")}>
                      {n.typeMeta.label}
                    </span>
                    {n.deliveredChannels.map((c) => (
                      <ChannelChip key={c} ch={c} />
                    ))}
                    <span className="text-[10px] text-ink-400">{timeAgo(n.at)}</span>
                  </div>
                </div>
                {!n.read && (
                  <button onClick={() => markRead(n.id)} className="shrink-0 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Preferences + preview */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Channel preferences</CardTitle>
              <CardDescription>Choose where each notification type lands — toggling applies to future alerts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="flex items-center justify-end gap-2 pb-1 text-[10px] font-bold uppercase tracking-wide text-ink-400">
                {CHANNELS.map((c) => (
                  <span key={c.key} className="w-10 text-center">{c.label}</span>
                ))}
              </div>
              {types.map((t) => {
                const row = prefs[t.key] ?? { ...ALL_ON };
                return (
                  <div key={t.key} className="flex items-center gap-2 border-b border-ink-50 py-2 last:border-0">
                    <span className="w-4 shrink-0 text-sm">{t.emoji}</span>
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-700">{t.label}</span>
                    {CHANNELS.map((c) => (
                      <button
                        key={c.key}
                        onClick={() => toggle(t.key, c.key)}
                        title={`${t.label} · ${c.label}`}
                        className={cn(
                          "flex h-8 w-10 items-center justify-center rounded-lg text-xs font-bold transition",
                          row[c.key] ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-300 hover:bg-ink-200",
                        )}
                      >
                        {row[c.key] ? "ON" : "–"}
                      </button>
                    ))}
                  </div>
                );
              })}
              <p className="pt-1 text-[11px] text-ink-400">
                WhatsApp is ready in the architecture — flip it on and alerts are queued through the same pipeline as SMS.
              </p>
              <Button className="mt-2 w-full" onClick={savePrefs}><Save className="h-4 w-4" /> Save preferences</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery preview</CardTitle>
              <CardDescription>Simulate an event and see every channel it would fire</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {types.map((t) => (
                  <FilterChip
                    key={t.key}
                    active={previewType === t.key}
                    onClick={() => setPreviewType(t.key)}
                    label={`${t.emoji} ${t.label}`}
                  />
                ))}
              </div>
              <div className="flex items-end justify-between rounded-2xl border border-ink-100 bg-cream/60 p-4">
                <div>
                  <p className="text-sm font-bold text-ink-900">{types.find((t) => t.key === previewType)?.label ?? "Event"}</p>
                  <p className="text-xs text-ink-400">{types.find((t) => t.key === previewType)?.desc ?? ""}</p>
                </div>
                <Send className="h-5 w-5 text-brand-600" />
              </div>
              <ul className="space-y-1.5">
                {CHANNELS.map((c) => {
                  const Icon = c.icon;
                  const on = previewRow[c.key];
                  return (
                    <li key={c.key} className="flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2">
                      <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", on ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-400")}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1 text-sm font-semibold text-ink-800">{c.label}</span>
                      <Badge tone={on ? "success" : "neutral"}>{on ? "Will deliver" : "Off"}</Badge>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

function SummaryCard({ label, value, sub, accent }: { label: string; value: string; sub: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-2xl border p-4", accent ? "border-brand-200 bg-brand-50/70" : "border-ink-100 bg-white")}>
      <p className="text-[11px] font-bold uppercase tracking-wide text-ink-400">{label}</p>
      <p className={cn("mt-1 font-display text-2xl font-black", accent ? "text-brand-700" : "text-ink-900")}>{value}</p>
      <p className="mt-0.5 text-[11px] text-ink-400">{sub}</p>
    </div>
  );
}

function FilterChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full px-2.5 py-1 text-[11px] font-bold transition",
        active ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-600 hover:bg-ink-200",
      )}
    >
      {label}
    </button>
  );
}

function ChannelChip({ ch }: { ch: Channel }) {
  const meta = CHANNELS.find((c) => c.key === ch);
  if (!meta) return null;
  const Icon = meta.icon;
  return (
    <span className="flex items-center gap-1 rounded-md bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold text-ink-600">
      <Icon className="h-3 w-3" /> {meta.label}
    </span>
  );
}