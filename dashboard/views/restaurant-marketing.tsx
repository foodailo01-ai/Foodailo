"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState, RatingStars, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { Megaphone, Send, Plus, Star, Users, Repeat2, MessageSquareHeart, Zap, CalendarClock, Sparkles, MessageCircle, Bell, Mail } from "lucide-react";

type Channel = "SMS" | "WHATSAPP" | "PUSH" | "EMAIL";

interface Campaign {
  id: string;
  restaurantId: string;
  name: string;
  channel: Channel;
  audience: { lastOrderDays?: number | null; minOrderCount?: number | null; minSpend?: number | null; loyaltyTier?: string | null; dineInOnly?: boolean; hasReview?: boolean | null };
  audienceCount: number;
  templateId: string | null;
  message: string;
  couponCode: string | null;
  status: "DRAFT" | "SCHEDULED" | "SENT";
  sentAt: string | null;
  reach: number;
  claimed: number;
}

interface Template {
  id: string;
  channel: Channel;
  title: string;
  body: string;
  tags: string[];
}

interface Invite {
  id: string;
  orderId: string;
  restaurantId: string;
  customerName: string;
  phone: string;
  rating: number | null;
  status: "PENDING" | "SENT" | "REPLIED";
  message: string;
  sentAt: string | null;
}

interface MarketingData {
  campaigns: Campaign[];
  templates: Template[];
  invites: Invite[];
  loyaltyLevels: { id: string; name: string }[];
  stats: { customers: number; repeatCustomers: number; segments: Record<string, number> };
}

const CHANNEL_ICON: Record<Channel, React.ReactNode> = {
  SMS: <MessageCircle className="h-4 w-4" />,
  WHATSAPP: <MessageSquareHeart className="h-4 w-4" />,
  PUSH: <Bell className="h-4 w-4" />,
  EMAIL: <Mail className="h-4 w-4" />,
};

const STATUS_TONE: Record<Campaign["status"], "neutral" | "info" | "success"> = { DRAFT: "neutral", SCHEDULED: "info", SENT: "success" };

export function MarketingSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<MarketingData | null>(null);
  const [builder, setBuilder] = React.useState(false);

  const load = React.useCallback(() => apiFetch<MarketingData>(`restaurant/marketing?restaurantId=${rid}`).then(setData).catch(() => push("Failed to load marketing data.", "error")), [rid, push]);
  React.useEffect(() => { load(); }, [load]);

  const campaigns = (data?.campaigns ?? []).filter((c) => c.status !== "SCHEDULED" || c.sentAt);
  const sent = campaigns.filter((c) => c.status === "SENT");
  const reach = sent.reduce((a, c) => a + c.reach, 0);
  const claimed = sent.reduce((a, c) => a + c.claimed, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Marketing center</h2>
          <p className="mt-0.5 text-xs text-ink-400">Message the right segment of past diners — win back lapsed customers, reward regulars, and turn happy orders into reviews.</p>
        </div>
        <button onClick={() => setBuilder(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Zap className="h-4 w-4" /> New campaign
        </button>
      </div>

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Campaigns sent" value={String(sent.length)} hint={`${claimed} redemptions total`} icon={<Send className="h-4 w-4" />} />
            <Stat label="Reach" value={String(reach)} hint="messages delivered" icon={<Megaphone className="h-4 w-4" />} />
            <Stat label="Claim rate" value={sent.length && reach ? `${((claimed / reach) * 100).toFixed(1)}%` : "—"} hint="coupon redemptions" icon={<Zap className="h-4 w-4" />} tone={reach && claimed / reach > 0.15 ? "ok" : "neutral"} />
            <Stat label="Repeat customers" value={String(data.stats.repeatCustomers)} hint={`of ${data.stats.customers} known diners`} icon={<Repeat2 className="h-4 w-4" />} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Campaigns</CardTitle>
                <CardDescription>Create once, Foodailo OTP-messages the matched segment.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {(data.campaigns).map((c) => (
                  <div key={c.id} className="rounded-xl border border-ink-100 p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", c.channel === "SMS" ? "bg-green-50 text-green-700" : c.channel === "WHATSAPP" ? "bg-emerald-50 text-emerald-600" : c.channel === "PUSH" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700")}>{CHANNEL_ICON[c.channel]}</span>
                      <p className="font-semibold text-ink-900">{c.name}</p>
                      <Badge tone={STATUS_TONE[c.status]}>{c.status.toLowerCase()}</Badge>
                      {c.status === "SENT" && <Badge tone="brand">{c.claimed}/{c.reach} claimed</Badge>}
                      <div className="ml-auto flex items-center gap-2">
                        <p className="text-xs text-ink-400">{c.status === "SENT" ? fmt(c.sentAt) : c.status === "SCHEDULED" ? `scheduled ${fmt(c.sentAt)}` : "draft"}</p>
                        {c.status !== "SENT" && (
                          <button onClick={() => mutate("restaurant/marketing/campaigns/send", { campaignId: c.id }, `"${c.name}" sent to ${c.audienceCount} diners`, load, push)} className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-brand-500">
                            <Send className="h-3 w-3" /> {c.status === "SCHEDULED" ? "Send now" : "Send"}
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm text-ink-600">{c.message}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <Badge tone="neutral"><Users className="h-3 w-3" /> {c.audienceCount} diners</Badge>
                      <Badge tone="neutral">{audienceLabel(c.audience)}</Badge>
                      {c.couponCode && <Badge tone="brand" outline>code {c.couponCode}</Badge>}
                    </div>
                  </div>
                ))}
                {data.campaigns.length === 0 && (
                  <EmptyState icon={<Megaphone className="h-5 w-5" />} title="No campaigns yet" description="Build your first retention campaign from a segment below." action={<button onClick={() => setBuilder(true)} className="rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white">New campaign</button>} />
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Ready-made segments</CardTitle>
                  <CardDescription>Audience sizes calculated from this restaurant's order history.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <SegmentRow label="Win-back (21+ days)" count={data.stats.segments.winback} icon={<Repeat2 className="h-4 w-4" />} />
                  <SegmentRow label="VIPs (gold tier)" count={data.stats.segments.vip} icon={<Sparkles className="h-4 w-4" />} />
                  <SegmentRow label="Reviewers" count={data.stats.segments.reviewers} icon={<Star className="h-4 w-4" />} />
                  <SegmentRow label="Never reviewed" count={data.stats.segments.nonReviewers} icon={<MessageSquareHeart className="h-4 w-4" />} />
                  <button onClick={() => setBuilder(true)} className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100">
                    <Plus className="h-3.5 w-3.5" /> Start from a segment
                  </button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Loyalty</CardTitle>
                  <CardDescription>Message by reward tier.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1.5">
                    {(data.loyaltyLevels ?? []).map((l) => (
                      <li key={l.id} className="flex items-center justify-between text-xs">
                        <span className="font-semibold capitalize text-ink-700">{l.name}</span>
                        <Badge tone="neutral">segment</Badge>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>

          <ReviewInvites rid={rid} data={data} onReload={load} push={push} />
        </>
      )}

      <CampaignBuilder open={builder} onClose={() => setBuilder(false)} rid={rid} data={data} onSaved={() => { setBuilder(false); load(); }} push={push} />
    </div>
  );
}

function ReviewInvites({ rid, data, onReload, push }: { rid: string; data: MarketingData; onReload: () => void; push: (m: string, k?: "error") => void }) {
  const [pending, setPending] = React.useState(false);
  const generate = () => {
    setPending(true);
    apiFetch<{ invites: Invite[] }>("restaurant/marketing/invites", { method: "POST", body: JSON.stringify({ restaurantId: rid }) })
      .then((r) => { push(`Generated ${r.invites.length} review invite(s) from recent delivered orders.`); onReload(); })
      .finally(() => setPending(false));
  };
  const sendInvite = (id: string) => mutate("restaurant/marketing/invites/send", { inviteId: id }, "Invite sent. The SMS lands in their Read app.", onReload, push);

  const inventory = [...data.invites].sort((a, b) => (a.status === "PENDING" ? -1 : 1) - (b.status === "PENDING" ? -1 : 1));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Review invites</CardTitle>
          <CardDescription>Automatically ask happy diners for a rating on Foodailo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {inventory.map((i) => (
            <div key={i.id} className="flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Star className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-900">{i.customerName} <span className="font-normal text-ink-400">· {i.orderId}</span></p>
                <p className="truncate text-xs text-ink-400">{i.message}</p>
              </div>
              {i.rating != null ? (
                <div className="text-right">
                  <RatingStars value={i.rating} className="justify-end" />
                  <p className="mt-0.5 text-[10px] font-semibold text-green-700">reviewed</p>
                </div>
              ) : (
                <Badge tone={i.status === "PENDING" ? "neutral" : "info"}>{i.status.toLowerCase()}</Badge>
              )}
              {i.status === "PENDING" && (
                <button onClick={() => sendInvite(i.id)} className="rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-brand-500">
                  Send
                </button>
              )}
            </div>
          ))}
          {inventory.length === 0 && <p className="py-8 text-center text-sm text-ink-400">No invites yet.</p>}
        </CardContent>
      </Card>

      <div className="rounded-2xl border border-dashed border-ink-200 bg-ink-50/40 p-5">
        <h3 className="font-display text-base font-bold text-ink-900">Turn deliveries into reviews</h3>
        <p className="mt-1 text-sm text-ink-500">
          Stars move the decision. Foodailo can auto-fire a short SMS invite after every delivered order — no more paper slips on the counter.
        </p>
        <div className="mt-3 rounded-xl border border-ink-100 bg-white p-3 text-xs text-ink-700 shadow-card sm:max-w-sm">
          <p className="font-mono text-xs text-ink-500">SMS preview</p>
          <p className="mt-1">{data.invites[0]?.message ?? "How was your order? {name} — rate {restaurant} on Foodailo."}</p>
          <p className="mt-1.5 text-[10px] text-ink-400">OTP channel · sent via Foodailo messaging</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={generate} disabled={pending} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800 disabled:opacity-60">
            {pending ? <Sparkles className="h-4 w-4 animate-pulse" /> : <Plus className="h-4 w-4" />} Generate from delivered orders
          </button>
        </div>
      </div>
    </div>
  );
}

function CampaignBuilder({ open, onClose, rid, data, onSaved, push }: { open: boolean; onClose: () => void; rid: string; data: MarketingData | null; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [channel, setChannel] = React.useState<Channel>("SMS");
  const [name, setName] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [coupon, setCoupon] = React.useState("");
  const [aud, setAud] = React.useState({ lastOrderDays: "" as string | number, minOrderCount: "" as string | number, minSpend: "" as string | number, loyaltyTier: "", targetReviewers: "all" as "all" | "reviewers" | "nonReviewers", dineInOnly: false });
  const [audCount, setAudCount] = React.useState<number | null>(null);
  const [schedule, setSchedule] = React.useState(false);
  const templates = data?.templates ?? [];

  const applyTemplate = (t: Template) => {
    setChannel(t.channel);
    setMessage(t.body);
    setCoupon((c) => c || "LOYAL20");
  };

  React.useEffect(() => {
    if (!open) return;
    setName("");
    setMessage(templates.find((t) => t.channel === "SMS")?.body ?? "");
    setCoupon("");
    setAudCount(null);
  }, [open, templates]);

  const estimate = () => {
    const a = {
      lastOrderDays: aud.lastOrderDays !== "" ? Number(aud.lastOrderDays) : null,
      minOrderCount: aud.minOrderCount !== "" ? Number(aud.minOrderCount) : null,
      minSpend: aud.minSpend !== "" ? Number(aud.minSpend) : null,
      loyaltyTier: aud.loyaltyTier || null,
      dineInOnly: aud.dineInOnly || undefined,
      hasReview: aud.targetReviewers === "reviewers" ? true : aud.targetReviewers === "nonReviewers" ? false : null,
    };
    apiFetch<{ count: number }>("restaurant/marketing/audience", { method: "POST", body: JSON.stringify({ restaurantId: rid, audience: a }) }).then((r) => setAudCount(r.count)).catch(() => push("Could not estimate audience.", "error"));
  };

  const save = () => {
    if (!name.trim() || !message.trim()) return push("Name your campaign and write a message.", "error");
    const a = {
      lastOrderDays: aud.lastOrderDays !== "" ? Number(aud.lastOrderDays) : null,
      minOrderCount: aud.minOrderCount !== "" ? Number(aud.minOrderCount) : null,
      minSpend: aud.minSpend !== "" ? Number(aud.minSpend) : null,
      loyaltyTier: aud.loyaltyTier || null,
      dineInOnly: aud.dineInOnly || false,
      hasReview: aud.targetReviewers === "reviewers" ? true : aud.targetReviewers === "nonReviewers" ? false : null,
    };
    apiFetch<{ campaign: Campaign }>("restaurant/marketing/campaigns", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, name: name.trim(), channel, message: message.trim(), couponCode: coupon.trim() || null, audience: a, schedule }),
    })
      .then(() => { push(schedule ? "Campaign scheduled." : "Draft saved."); onSaved(); })
      .catch(() => push("Could not create campaign.", "error"));
  };

  return (
    <Modal open={open} onClose={onClose} title="New campaign" size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={estimate} className="rounded-xl border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100">Estimate audience</button>
            {audCount != null && <Badge tone="brand"><Users className="h-3 w-3" /> ~{audCount} diners</Badge>}
          </div>
          <button onClick={save} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">
            {schedule ? <CalendarClock className="h-4 w-4" /> : <Send className="h-4 w-4" />} {schedule ? "Schedule" : "Save draft"}
          </button>
        </div>
      }>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Campaign name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Win back lapsed diners" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Channel</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(["SMS", "WHATSAPP", "PUSH", "EMAIL"] as Channel[]).map((ch) => (
                <button key={ch} onClick={() => setChannel(ch)} className={cn("flex h-10 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-bold", channel === ch ? "border-brand-400 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-400 hover:border-ink-300")}>
                  {CHANNEL_ICON[ch]}
                  {ch.toLowerCase()}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Audience</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input value={aud.lastOrderDays} onChange={(e) => setAud((a) => ({ ...a, lastOrderDays: e.target.value }))} placeholder="Not ordered in X days" className="h-9 rounded-xl border border-ink-200 px-2" />
              <input value={aud.minOrderCount} onChange={(e) => setAud((a) => ({ ...a, minOrderCount: e.target.value }))} placeholder="Min order count" className="h-9 rounded-xl border border-ink-200 px-2" />
              <input value={aud.minSpend} onChange={(e) => setAud((a) => ({ ...a, minSpend: e.target.value }))} placeholder="Min lifetime spend (Rs.)" className="h-9 rounded-xl border border-ink-200 px-2 sm:col-span-2" />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <select value={aud.loyaltyTier} onChange={(e) => setAud((a) => ({ ...a, loyaltyTier: e.target.value }))} className="h-9 rounded-xl border border-ink-200 bg-white px-2 text-xs">
                <option value="">Any loyalty tier</option>
                {["member", "silver", "gold", "premium"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={aud.targetReviewers} onChange={(e) => setAud((a) => ({ ...a, targetReviewers: e.target.value as typeof a.targetReviewers }))} className="h-9 rounded-xl border border-ink-200 bg-white px-2 text-xs">
                <option value="all">Everyone</option>
                <option value="reviewers">Reviewed before</option>
                <option value="nonReviewers">Never reviewed</option>
              </select>
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs font-medium text-ink-600">
              <input type="checkbox" checked={aud.dineInOnly} onChange={(e) => setAud((a) => ({ ...a, dineInOnly: e.target.checked }))} className="h-4 w-4 rounded border-ink-300" />
              Dine-in customers only (QR ordering)
            </label>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Message</label>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={5} className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
            <p className="mt-1 text-[11px] text-ink-400">{message.length} chars · ~Rs. {Math.ceil(message.length / 160)}/SMS</p>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Coupon code (optional)</label>
            <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="WINBACK15" className="h-10 w-full rounded-xl border border-ink-200 px-3 font-mono text-sm uppercase" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Template</label>
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {templates.map((t) => (
                <button key={t.id} onClick={() => applyTemplate(t)} className="block w-full rounded-xl border border-ink-100 px-3 py-2 text-left text-xs hover:border-brand-300 hover:bg-brand-50/40">
                  <p className="flex items-center gap-1.5 font-bold text-ink-800">{CHANNEL_ICON[t.channel]} {t.title}</p>
                  <p className="mt-0.5 truncate text-ink-500">{t.body}</p>
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-ink-600">
            <input type="checkbox" checked={schedule} onChange={(e) => setSchedule(e.target.checked)} className="h-4 w-4 rounded border-ink-300" />
            Schedule for tomorrow morning instead of sending later
          </label>
        </div>
      </div>
    </Modal>
  );
}

function audienceLabel(a: Campaign["audience"]) {
  const parts: string[] = [];
  if (a.loyaltyTier) parts.push(`${a.loyaltyTier} tier`);
  if (a.lastOrderDays != null) parts.push(`lapsed ${a.lastOrderDays}d`);
  if (a.minOrderCount != null) parts.push(`${a.minOrderCount}+ orders`);
  if (a.minSpend != null) parts.push(`Rs. ${a.minSpend}+ spent`);
  if (a.hasReview === true) parts.push("reviewed");
  if (a.hasReview === false) parts.push("no review");
  if (a.dineInOnly) parts.push("dine-in");
  return parts.length ? parts.join(" · ") : "all diners";
}

function SegmentRow({ label, count, icon }: { label: string; count: number; icon: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2.5">
      <span className="flex items-center gap-2 text-xs font-semibold text-ink-700">{icon}{label}</span>
      <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{count}</span>
    </div>
  );
}

function mutate(url: string, body: Record<string, unknown>, msg: string, reload: () => void, push: (m: string, k?: "error") => void) {
  apiFetch<unknown>(url, { method: "POST", body: JSON.stringify(body) }).then(() => { push(msg); reload(); }).catch(() => push("Request failed.", "error"));
}

function Stat({ label, value, hint, icon, tone }: { label: string; value: string; hint: string; icon: React.ReactNode; tone?: "ok" | "neutral" }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", tone === "ok" ? "bg-green-50 text-green-700" : "bg-brand-50 text-brand-600")}>{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}

function fmt(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}