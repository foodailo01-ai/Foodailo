"use client";

import * as React from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { cn, formatNepaliRupees } from "@/lib/utils";
import { apiFetch } from "@/lib/api/client";
import { Check, Loader2, Phone, PhoneCall, PhoneOff, Users } from "lucide-react";

type CallStatus = "queued" | "ringing" | "connected" | "ended";
type CallTarget = { id: string; name: string; phone: string; role: string; kind: "owner" | "on-duty"; status: CallStatus };
type DutyStaff = { id: string; name: string; phone: string; position: string; shift?: string; userId?: string; active?: boolean };
type DutyAttendance = { staffId: string; date: string; status: string; checkedIn?: string; checkedOut?: string; clockedInAt?: string; clockedOutAt?: string };
type DutyHub = { staff: DutyStaff[]; attendance: DutyAttendance[] };

const WORKING_STATUSES = new Set(["PRESENT", "LATE", "LATE_REVIEW", "OVERTIME", "HALF_DAY"]);
const phoneKey = (phone?: string | null) => (phone ?? "").replace(/\D/g, "");

/**
 * Who gets the auto-call when auto-accept fires:
 * the owner plus every active teammate whose attendance shows them on duty today.
 */
async function loadCallRoster(rid: string): Promise<CallTarget[]> {
  const [meRes, hub] = await Promise.all([
    apiFetch<{ user: { id: string; name: string; phone?: string | null; role: string } | null }>("auth/me").catch(() => null),
    apiFetch<DutyHub>(`restaurant/staffhub?restaurantId=${rid}`).catch(() => null),
  ]);

  const me = meRes?.user ?? null;
  const staff = (hub?.staff ?? []).filter((s) => s.active !== false);
  const staffById = new Map(staff.map((s) => [s.id, s]));
  const today = new Date().toISOString().slice(0, 10);
  const todayRows = (hub?.attendance ?? []).filter((a) => a.date === today);
  const liveRows = todayRows.filter(
    (a) => WORKING_STATUSES.has(a.status) && !a.checkedOut && (a.clockedInAt ? !a.clockedOutAt : Boolean(a.checkedIn))
  );
  const dutyRows = liveRows.length ? liveRows : todayRows.filter((a) => WORKING_STATUSES.has(a.status));

  const targets: CallTarget[] = [];
  const seenPhones = new Set<string>();
  const seenStaffIds = new Set<string>();

  const ownerStaff = me ? staff.find((s) => s.userId === me.id) : null;
  const fallbackOwner = staff.find((s) => /owner/i.test(s.name)) ?? staff.find((s) => s.position === "Manager");

  if (me) {
    targets.push({
      id: `owner-${me.id}`,
      name: me.name,
      phone: me.phone || ownerStaff?.phone || "Phone not on file",
      role: me.role === "RESTAURANT_OWNER" ? "Owner" : me.role === "RESTAURANT_MANAGER" ? "Manager" : "Owner",
      kind: "owner",
      status: "queued",
    });
    seenPhones.add(phoneKey(me.phone || ownerStaff?.phone));
  } else if (fallbackOwner) {
    targets.push({
      id: fallbackOwner.id,
      name: fallbackOwner.name,
      phone: fallbackOwner.phone || "Phone not on file",
      role: fallbackOwner.position,
      kind: "owner",
      status: "queued",
    });
    seenStaffIds.add(fallbackOwner.id);
    seenPhones.add(phoneKey(fallbackOwner.phone));
  }

  for (const row of dutyRows) {
    const s = staffById.get(row.staffId);
    if (!s || seenStaffIds.has(s.id)) continue;
    if (me && (s.userId === me.id || (phoneKey(s.phone) && phoneKey(s.phone) === phoneKey(me.phone)))) continue;
    const key = phoneKey(s.phone);
    if (key && seenPhones.has(key)) continue;
    seenStaffIds.add(s.id);
    if (key) seenPhones.add(key);
    targets.push({
      id: s.id,
      name: s.name,
      phone: s.phone || "Phone not on file",
      role: [s.position, s.shift ? `${s.shift} shift` : null].filter(Boolean).join(" · "),
      kind: "on-duty",
      status: "queued",
    });
  }

  return targets;
}

type Profile = {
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
};

const PRICE_LABEL: Record<1 | 2 | 3, string> = { 1: "Budget", 2: "Moderate", 3: "Premium" };
const inputCls =
  "h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100";

function profileInitials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
}

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    apiFetch<T>(path)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [path, key]);
  return { data, loading };
}

export function SettingsSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [prefs, setPrefs] = React.useState({ autoAccept: false, notifications: ["New order", "Low stock", "New review"], emailDaily: true, vegOnly: false });
  const { data: billing } = useFetch<{ plan: any; subscription: any; usage: { orders30: number; gmv30: number; seats: number }; invoices: any[] }>(`restaurant/billing?restaurantId=${rid}`, `billing-${rid}`);
  const plan = billing?.plan;
  const sub = billing?.subscription;

  const [dutyCount, setDutyCount] = React.useState<number | null>(null);
  const [callOpen, setCallOpen] = React.useState(false);
  const [callPhase, setCallPhase] = React.useState<"idle" | "loading" | "dialling" | "live" | "ended">("idle");
  const [callTargets, setCallTargets] = React.useState<CallTarget[]>([]);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  React.useEffect(() => {
    let alive = true;
    loadCallRoster(rid)
      .then((roster) => alive && setDutyCount(roster.filter((t) => t.kind === "on-duty").length))
      .catch(() => alive && setDutyCount(0));
    return () => { alive = false; };
  }, [rid]);

  React.useEffect(() => () => clearTimers(), []);

  const endCalls = (message?: string) => {
    clearTimers();
    setCallTargets((prev) => prev.map((t) => (t.status === "ringing" || t.status === "connected" ? { ...t, status: "ended" } : t)));
    setCallPhase("ended");
    if (message) push(message);
  };

  const closeCallModal = () => {
    if (callPhase !== "ended") endCalls();
    setCallOpen(false);
  };

  /** Fires the auto-call broadcast to the owner + teammates on duty. */
  const startBroadcast = async (trigger: "auto-accept" | "test") => {
    clearTimers();
    setCallOpen(true);
    setCallPhase("loading");
    setCallTargets([]);
    let roster: CallTarget[] = [];
    try { roster = await loadCallRoster(rid); } catch { roster = []; }
    if (!roster.length) { setCallPhase("ended"); return; }

    const onDuty = roster.filter((t) => t.kind === "on-duty").length;
    setDutyCount(onDuty);
    setCallTargets(roster.map((t) => ({ ...t, status: "queued" })));
    setCallPhase("dialling");
    roster.forEach((target, i) => {
      timers.current.push(setTimeout(() => {
        setCallTargets((prev) => prev.map((t) => (t.id === target.id ? { ...t, status: "ringing" } : t)));
      }, 250 + i * 220));
      timers.current.push(setTimeout(() => {
        setCallTargets((prev) => prev.map((t) => (t.id === target.id ? { ...t, status: "connected" } : t)));
      }, 1700 + i * 450));
    });
    timers.current.push(setTimeout(() => setCallPhase("live"), 1200));

    const people = `${onDuty} on-duty teammate${onDuty === 1 ? "" : "s"}`;
    push(trigger === "auto-accept"
      ? `Auto-accept on — calling the owner and ${people} now.`
      : `Test call started — dialling the owner and ${people}.`);
  };

  const toggle = (k: keyof typeof prefs) => {
    const next = !prefs[k];
    setPrefs((p) => ({ ...p, [k]: next }));
    if (k === "autoAccept") {
      if (next) void startBroadcast("auto-accept");
      else endCalls("Auto-accept off — auto-call broadcast ended.");
      return;
    }
    push("Preferences updated (demo — reset on reload).");
  };

  return (
    <>
      <SectionHeader title="Restaurant settings" sub="Order flows, notifications and guidelines — the switches Foodailo respects" />
      <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardHeader><CardTitle>Order handling</CardTitle><CardDescription>How new orders reach your kitchen</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              <ToggleRow
                label="Auto-accept orders"
                desc={prefs.autoAccept ? `Auto-calls owner + ${dutyCount ?? "…"} on-duty teammate${dutyCount === 1 ? "" : "s"}` : "Accept instantly instead of waiting for you"}
                on={prefs.autoAccept}
                onClick={() => toggle("autoAccept")}
              />
              <ToggleRow label="Veg-first kitchen mode" desc="Prioritise veg tickets during rush" on={prefs.vegOnly} onClick={() => toggle("vegOnly")} />

              <div className="mt-1 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600">
                    <PhoneCall className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink-900">Auto-call on auto-accept</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">
                      The moment auto-accept turns on, Foodailo calls the owner and every teammate on duty — nobody misses that the kitchen is live.
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700">
                      <Users className="h-3 w-3" />
                      {dutyCount === null ? "Checking who's on duty…" : `${dutyCount} on duty now`}
                    </p>
                  </div>
                  <button
                    onClick={() => void startBroadcast("test")}
                    className="shrink-0 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50"
                  >
                    Test call
                  </button>
                </div>
              </div>

              <p className="text-xs text-ink-400">Auto-accept keeps confirm times low — a big lever for placement and repetition.</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Notifications</CardTitle><CardDescription>What Foodailo pings your team about</CardDescription></CardHeader>
            <CardContent className="space-y-2">
              {["New order", "Low stock", "New review"].map((n) => (
                <ToggleRow key={n} label={n} desc="" on={prefs.notifications.includes(n)} onClick={() => setPrefs((p) => ({ ...p, notifications: p.notifications.includes(n) ? p.notifications.filter((x) => x !== n) : [...p.notifications, n] }))} />
              ))}
              <ToggleRow label="Daily summary email" desc="Orders, revenue and alerts at 9pm" on={prefs.emailDaily} onClick={() => toggle("emailDaily")} />
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>Plan & billing</CardTitle><CardDescription>Your Foodailo SaaS subscription and marketplace fees</CardDescription></CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="rounded-lg bg-ink-900 px-3 py-2 text-white">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{plan?.name ?? "Professional"}</span>
                    <span className="text-xs text-ink-300">{sub?.status === "ACTIVE" ? "Active" : (sub?.status ?? "Trial")}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-300">
                    {formatNepaliRupees(plan?.monthlyPrice ?? 3499)}/month{sub?.renewsAt ? ` · renews ${new Date(sub.renewsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                  </p>
                </div>
                <InfoRow label="Order commission" value={`${plan?.orderCommissionPct ?? 10}%`} />
                <InfoRow label="Delivery fee share" value={`${plan?.deliveryFeeSharePct ?? 75}%`} />
                <InfoRow label="Plan seats" value={plan?.seats ? String(plan.seats) : "—"} />
                <InfoRow label="Usage — 30d" value={`${billing?.usage?.orders30 ?? 0} orders · ${formatNepaliRupees(billing?.usage?.gmv30 ?? 0, { compact: true })} GMV`} />
                <InfoRow label="Invoices" value={`${billing?.invoices?.length ?? 0} issued`} />
                <p className="mt-2 rounded-lg bg-brand-50/70 px-3 py-2 text-xs text-brand-800">
                  {plan?.id === "plan_enterprise" ? "Enterprise contract — Talk to Sales for renewals." : "Upgrade in Foodailo Admin → Restaurants to change plan."}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Public profile</CardTitle>
                <CardDescription>What customers see on your Foodailo profile page</CardDescription>
              </CardHeader>
              {billing && <ProfileEditor rid={rid} />}
            </Card>
          </div>
        </div>

      <Modal
        open={callOpen}
        onClose={closeCallModal}
        title={<span className="flex items-center gap-2"><PhoneCall className="h-5 w-5 text-brand-600" /> Auto-call broadcast</span>}
        size="md"
        footer={
          <div className="flex w-full justify-end gap-2">
            {callPhase !== "ended" && (
              <button onClick={() => endCalls("All calls ended.")} className="inline-flex items-center gap-1.5 rounded-xl bg-danger px-4 py-2 text-sm font-bold text-white hover:bg-red-600">
                <PhoneOff className="h-4 w-4" /> End calls
              </button>
            )}
            <button onClick={closeCallModal} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">
              {callPhase === "ended" ? "Close" : "Done"}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl bg-ink-900 px-4 py-3 text-white">
            <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600", callPhase === "dialling" && "animate-pulse")}>
              <PhoneCall className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">
                {callPhase === "loading" && "Building the on-duty call list…"}
                {callPhase === "dialling" && "Ringing owner + on-duty team…"}
                {callPhase === "live" && "Call broadcast live"}
                {callPhase === "ended" && "Calls ended"}
              </p>
              <p className="text-[11px] text-ink-300">
                Triggered by auto-accept · {new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            {callPhase === "live" && (
              <Badge tone="success"><span className="mr-1 h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" /> Live</Badge>
            )}
          </div>

          {callPhase === "loading" ? (
            <div className="flex items-center gap-2 rounded-xl border border-ink-100 px-3 py-4 text-sm text-ink-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking attendance and dialling order…
            </div>
          ) : callTargets.length === 0 ? (
            <div className="rounded-xl border border-ink-100 px-3 py-4 text-sm text-ink-500">
              No reachable team numbers found for this restaurant yet.
            </div>
          ) : (
            <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100">
              {callTargets.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 font-display text-xs font-black text-brand-700">
                    {profileInitials(t.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink-900">
                      {t.name}
                      {t.kind === "owner" && <Badge tone="brand">Owner</Badge>}
                      {t.kind === "on-duty" && <Badge tone="success">On duty</Badge>}
                    </p>
                    <p className="truncate text-[11px] text-ink-400">{t.role} · {t.phone}</p>
                  </div>
                  <CallStatusChip status={t.status} />
                </li>
              ))}
            </ul>
          )}

          <p className="text-[11px] text-ink-400">
            Demo simulation — calls appear here only; no real phone numbers are dialled.
          </p>
        </div>
      </Modal>
    </>
  );
}

function CallStatusChip({ status }: { status: CallStatus }) {
  const map: Record<CallStatus, { label: string; cls: string; icon: React.ReactNode }> = {
    queued: { label: "Queued", cls: "bg-ink-100 text-ink-500", icon: <Phone className="h-3 w-3" /> },
    ringing: { label: "Ringing", cls: "bg-amber-50 text-amber-700", icon: <PhoneCall className="h-3 w-3 animate-pulse" /> },
    connected: { label: "Connected", cls: "bg-green-50 text-green-700", icon: <Check className="h-3 w-3" /> },
    ended: { label: "Ended", cls: "bg-ink-100 text-ink-500", icon: <PhoneOff className="h-3 w-3" /> },
  };
  const s = map[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold", s.cls)}>
      {s.icon} {s.label}
    </span>
  );
}

function ProfileEditor({ rid }: { rid: string }) {
  const { push } = useToast();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [form, setForm] = React.useState<Profile | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    apiFetch<{ profile: Profile }>(`restaurant/profile?restaurantId=${rid}`)
      .then((d) => {
        if (!alive) return;
        setProfile(d.profile);
        setForm({
          ...d.profile,
          openingHours: d.profile.openingHours.map((h) => ({ ...h })),
        });
      })
      .catch(() => alive && push("Could not load profile (demo)."));
    return () => {
      alive = false;
    };
  }, [rid, push]);

  if (!form) {
    return (
      <CardContent>
        <p className="text-sm text-ink-400">Loading profile…</p>
      </CardContent>
    );
  }

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const save = async () => {
    setSaving(true);
    try {
      const d = await apiFetch<{ profile: Profile }>("restaurant/profile/update", {
        method: "POST",
        body: JSON.stringify({ restaurantId: rid, ...form }),
      });
      setProfile(d.profile);
      setForm({ ...d.profile, openingHours: d.profile.openingHours.map((h) => ({ ...h })) });
      push("Public profile updated.");
      window.dispatchEvent(new Event("foodailo:refresh"));
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <CardContent className="space-y-4">
      {/* Branding + badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-xl font-display text-base font-black text-white"
            style={{ background: form.imageHue }}
          >
            {profileInitials(form.name)}
          </span>
          <div>
            <p className="text-sm font-bold text-ink-900">{form.name}</p>
            <p className="text-xs text-ink-400">logo preview · {form.slug}</p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {form.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Not verified</Badge>}
          <span className="text-[10px] text-ink-400">Badge is set by Foodailo admin</span>
        </div>
        <Link href={`/restaurant/${form.slug}`} target="_blank" className="text-sm font-semibold text-brand-700 hover:underline">
          View public profile ↗
        </Link>
      </div>

      {/* Cover + logo colors */}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Cover colour</span>
          <span className="flex items-center gap-2 rounded-xl border border-ink-200 p-2">
            <input type="color" value={form.coverHue} onChange={(e) => set("coverHue", e.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" />
            <span className="text-xs font-mono text-ink-500">{form.coverHue}</span>
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Logo accent</span>
          <span className="flex items-center gap-2 rounded-xl border border-ink-200 p-2">
            <input type="color" value={form.imageHue} onChange={(e) => set("imageHue", e.target.value)} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0" />
            <span className="text-xs font-mono text-ink-500">{form.imageHue}</span>
          </span>
        </label>
      </div>

      {/* Core fields */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Restaurant name">
          <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={80} />
        </Field>
        <Field label="Cuisine">
          <input className={inputCls} value={form.cuisine} onChange={(e) => set("cuisine", e.target.value)} maxLength={60} />
        </Field>
      </div>
      <Field label="Tagline">
        <input className={inputCls} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={140} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Area">
          <input className={inputCls} value={form.area} onChange={(e) => set("area", e.target.value)} maxLength={40} />
        </Field>
        <Field label="City">
          <input className={inputCls} value={form.city} onChange={(e) => set("city", e.target.value)} maxLength={40} />
        </Field>
      </div>

      {/* Service metrics */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Delivery time (min)">
          <input type="number" min={10} max={120} className={inputCls} value={form.deliveryTimeMin} onChange={(e) => set("deliveryTimeMin", Number(e.target.value))} />
        </Field>
        <Field label="Delivery fee (Rs)">
          <input type="number" min={0} max={500} className={inputCls} value={form.deliveryFee} onChange={(e) => set("deliveryFee", Number(e.target.value))} />
        </Field>
        <Field label="Min order (Rs)">
          <input type="number" min={0} max={5000} className={inputCls} value={form.minOrder} onChange={(e) => set("minOrder", Number(e.target.value))} />
        </Field>
        <Field label="Rating">
          <input type="number" min={1} max={5} step={0.1} className={inputCls} value={form.rating} onChange={(e) => set("rating", Number(e.target.value))} />
        </Field>
        <Field label="Review count">
          <input type="number" min={0} className={inputCls} value={form.reviewCount} onChange={(e) => set("reviewCount", Number(e.target.value))} />
        </Field>
        <Field label="Price range">
          <select className={cn(inputCls, "appearance-none")} value={form.priceLevel} onChange={(e) => set("priceLevel", Number(e.target.value) as 1 | 2 | 3)}>
            <option value={1}>{PRICE_LABEL[1]}</option>
            <option value={2}>{PRICE_LABEL[2]}</option>
            <option value={3}>{PRICE_LABEL[3]}</option>
          </select>
        </Field>
      </div>

      {/* Opening hours */}
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-400">Opening hours</p>
        <div className="space-y-1.5 rounded-xl border border-ink-100 bg-cream/50 p-3">
          {form.openingHours.map((h, i) => (
            <div key={h.day} className="flex items-center gap-2 text-sm">
              <span className="w-24 shrink-0 font-semibold text-ink-700">{h.day}</span>
              <input
                type="time"
                disabled={h.closed}
                className={cn(inputCls, "h-9 flex-1", h.closed && "opacity-40")}
                value={h.open}
                onChange={(e) => setForm((f) => f && { ...f, openingHours: f.openingHours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)) })}
              />
              <span className="text-ink-400">–</span>
              <input
                type="time"
                disabled={h.closed}
                className={cn(inputCls, "h-9 flex-1", h.closed && "opacity-40")}
                value={h.close}
                onChange={(e) => setForm((f) => f && { ...f, openingHours: f.openingHours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)) })}
              />
              <label className="flex w-16 shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-500">
                <input type="checkbox" checked={h.closed} onChange={(e) => setForm((f) => f && { ...f, openingHours: f.openingHours.map((x, j) => (j === i ? { ...x, closed: e.target.checked } : x)) })} />
                Closed
              </label>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-ink-800 disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save profile"}
      </button>
    </CardContent>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</span>
      {children}
    </label>
  );
}

function ToggleRow({ label, desc, on, onClick }: { label: string; desc: string; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center justify-between gap-3 rounded-xl border border-ink-100 px-3 py-2.5 text-left hover:border-brand-300/60">
      <span>
        <span className="block text-sm font-semibold text-ink-900">{label}</span>
        {desc && <span className="block text-xs text-ink-400">{desc}</span>}
      </span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition", on ? "bg-brand-600" : "bg-ink-200")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition", on ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900">{value}</span>
    </div>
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