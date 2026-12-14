"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatNepaliRupees } from "@/lib/utils";
import { Tag, Megaphone, Send, Plus, Users } from "lucide-react";

interface CampaignData {
  campaigns: any[];
  templates: any[];
  stats: any;
}

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const load = React.useCallback(() => {
    let alive = true;
    setLoading(true);
    apiFetch<T>(path)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [path]);
  React.useEffect(() => load(), [load]);
  return { data, loading, load };
}

export function CouponsSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const { data, loading, load } = useFetch<CampaignData>(`restaurant/marketing?restaurantId=${rid}`, `cup-${rid}`);
  const [create, setCreate] = React.useState(false);
  const campaigns = data?.campaigns ?? [];

  const send = (c: any) => {
    apiFetch("restaurant/marketing/campaigns/send", { method: "POST", body: JSON.stringify({ campaignId: c.id }) })
      .then(() => { push(`${c.name} sent to ${c.audienceCount} customers.`); load(); })
      .catch(() => push("Could not send campaign.", "error"));
  };

  return (
    <>
      <SectionHeader title="Coupons & offers" sub="Create coupon campaigns, target segments, and drive repeat orders" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Campaigns", value: String(campaigns.length), hint: `${campaigns.filter((c) => c.status === "SENT").length} sent`, icon: <Megaphone className="h-4 w-4" />, accent: true },
            { label: "Audience", value: String(data?.stats?.customers ?? 0), hint: `${data?.stats?.repeatCustomers ?? 0} repeat`, icon: <Users className="h-4 w-4" /> },
            { label: "Reach", value: String(campaigns.reduce((a, c) => a + (c.reach ?? 0), 0)), hint: "total messages delivered", icon: <Send className="h-4 w-4" /> },
            { label: "Claimed", value: String(campaigns.reduce((a, c) => a + (c.claimed ?? 0), 0)), hint: "coupon redemptions", icon: <Tag className="h-4 w-4" /> },
          ]} />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-ink-50 p-1">
              {(["winback", "vip", "reviewers", "nonReviewers"] as const).map((k) => (
                <span key={k} className="rounded-lg px-2.5 py-1 text-xs font-semibold text-ink-600">{k === "nonReviewers" ? "No review yet" : k}: {data?.stats?.segments?.[k]?.length ?? 0}</span>
              ))}
            </div>
            <button onClick={() => setCreate(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800"><Plus className="h-4 w-4" /> New coupon campaign</button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {campaigns.map((c) => (
              <Card key={c.id}>
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle className="flex items-center gap-2">{c.name}</CardTitle>
                    <CardDescription>{c.channel} · audience {c.audienceCount}</CardDescription>
                  </div>
                  <Badge tone={c.status === "SENT" ? "success" : c.status === "SCHEDULED" ? "info" : "neutral"}>{c.status}</Badge>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="text-xs text-ink-600 line-clamp-2">{c.message}</p>
                  <div className="flex items-center gap-2">
                    {c.couponCode && <span className="rounded-lg bg-brand-50 px-2 py-1 font-mono text-xs font-bold text-brand-700">{c.couponCode}</span>}
                    <span className="text-xs text-ink-400">{c.reach ?? 0} reached · {c.claimed ?? 0} claimed</span>
                  </div>
                  {c.status !== "SENT" ? (
                    <button onClick={() => send(c)} className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-500"><Send className="h-3.5 w-3.5" /> Send now</button>
                  ) : (
                    <p className="text-xs text-green-700">Sent {new Date(c.sentAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
                  )}
                </CardContent>
              </Card>
            ))}
            {campaigns.length === 0 && (
              <Card className="md:col-span-2"><CardContent className="py-12 text-center text-sm text-ink-400">No campaigns yet — create your first coupon.</CardContent></Card>
            )}
          </div>
        </>
      )}

      <CreateCouponModal open={create} onClose={() => setCreate(false)} rid={rid} selAudiences={data?.stats?.segments} onSaved={() => { load(); }} push={push} />
    </>
  );
}

function CreateCouponModal({ open, onClose, rid, selAudiences, onSaved, push }: { open: boolean; onClose: () => void; rid: string; selAudiences?: any; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [name, setName] = React.useState("");
  const [channel, setChannel] = React.useState("WHATSAPP");
  const [message, setMessage] = React.useState("");
  const [code, setCode] = React.useState("");
  const [forWhom, setForWhom] = React.useState("winback");

  const save = () => {
    if (!name.trim() || !message.trim()) return push("Campaign name and message are required.", "error");
    apiFetch("restaurant/marketing/campaigns", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, name: name.trim(), channel, message: message.trim(), couponCode: code.trim() || null, audience: { lastOrderDays: forWhom === "winback" ? 21 : null, loyaltyTier: forWhom === "vip" ? "gold" : null, hasReview: forWhom === "reviewers" ? true : forWhom === "nonReviewers" ? false : null } }),
    })
      .then(() => { push(`Coupon campaign "${name.trim()}" staged. Send when ready.`); onSaved(); onClose(); setName(""); setMessage(""); setCode(""); })
      .catch(() => push("Audience filters matched nobody — widen them.", "error"));
  };

  return (
    <Modal open={open} onClose={onClose} title="New coupon campaign" size="sm" footer={
      <div className="flex w-full justify-end gap-2">
        <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
        <button onClick={save} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Stage campaign</button>
      </div>
    }>
      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Campaign name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Weekend momo deal" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Channel</label>
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {["SMS", "WHATSAPP", "PUSH", "EMAIL"].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Audience segment</label>
          <select value={forWhom} onChange={(e) => setForWhom(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            <option value="winback">Win-back · 21d inactive ({selAudiences?.winback?.length ?? 0})</option>
            <option value="vip">VIP · Gold tier ({selAudiences?.vip?.length ?? 0})</option>
            <option value="reviewers">Reviewers ({selAudiences?.reviewers?.length ?? 0})</option>
            <option value="nonReviewers">No review yet ({selAudiences?.nonReviewers?.length ?? 0})</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Coupon code (optional)</label>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="MOMO10" className="h-10 w-full rounded-xl border border-ink-200 px-3 font-mono text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Message</label>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Show them a reason to come back…" className="w-full rounded-xl border border-ink-200 px-3 py-2 text-sm" />
        </div>
        <p className="text-xs text-ink-400"><Megaphone className="mr-1 inline h-3.5 w-3.5" /> Campaigns start as draft — review the audience count, then send from the list.</p>
      </div>
    </Modal>
  );
}

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
      <p className="mt-0.5 text-xs text-ink-400">{sub}</p>
    </div>
  );
}