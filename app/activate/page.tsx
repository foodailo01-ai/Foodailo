"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { apiFetch, storeClientSession, ROLE_HOME } from "@/lib/api/client";
import { Input, Field } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Logo } from "@/components/ui/logo";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";
import { CheckCircle2, KeyRound, Mail, MessageSquare, Phone, ShieldCheck, UserRound, Store, Clock } from "lucide-react";

interface InviteInfo {
  invite: { id: string; status: "PENDING" | "ACCEPTED" | "EXPIRED"; channels: string[]; sentAt: string; acceptedAt: string | null; acceptedBy: string | null; expiresAt: string };
  staff: { id: string; name: string; phone: string; position: string };
  restaurant: { id: string; name: string; area: string; city: string } | null;
  invitedBy: string | null;
}

function ActivateForm({ token }: { token: string }) {
  const router = useRouter();
  const { push } = useToast();
  const [info, setInfo] = React.useState<InviteInfo | null>(null);
  const [loadErr, setLoadErr] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [name, setName] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  React.useEffect(() => {
    apiFetch<InviteInfo>(`staff-invite?token=${encodeURIComponent(token)}`)
      .then((d) => {
        setInfo(d);
        setName(d.staff.name);
      })
      .catch((e) => setLoadErr(e instanceof Error ? e.message : "Could not load invitation."))
      .finally(() => setLoading(false));
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) return push("PIN must be at least 4 digits.", "error");
    if (pin !== confirm) return push("PINs do not match.", "error");
    setBusy(true);
    try {
      const { user } = await apiFetch<{ user: any }>("staff/activate", {
        method: "POST",
        body: JSON.stringify({ token, name: name.trim(), password: pin }),
      });
      storeClientSession(user);
      push(`Welcome to Foodailo, ${user.name ?? name.trim()}!`);
      setDone(true);
    } catch (err) {
      push(err instanceof Error ? err.message : "Activation failed.", "error");
      setDone(false);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-5 w-2/3 animate-pulse rounded bg-ink-100" />
        <div className="h-28 w-full animate-pulse rounded-2xl bg-ink-50" />
        <div className="h-10 w-full animate-pulse rounded-xl bg-ink-100" />
      </div>
    );
  }

  if (loadErr || !info) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50">
          <KeyRound className="h-6 w-6 text-red-500" />
        </div>
        <h2 className="font-display text-xl font-bold text-ink-900">Link not recognised</h2>
        <p className="mt-2 text-sm text-ink-500">{loadErr ?? "This activation link is invalid."}</p>
        <Button variant="dark" className="mt-5" onClick={() => router.push("/login")}>Go to login</Button>
      </div>
    );
  }

  if (info.invite.status === "ACCEPTED") {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50">
          <CheckCircle2 className="h-6 w-6 text-green-600" />
        </div>
        <h2 className="font-display text-xl font-bold text-ink-900">Account already activated</h2>
        <p className="mt-2 text-sm text-ink-500">
          {info.staff.name} joined {info.restaurant?.name ?? "the restaurant"} on {info.invite.acceptedAt ? formatDate(info.invite.acceptedAt) : "a previous visit"}.
          Just log in with your phone + PIN.
        </p>
        <Button variant="dark" className="mt-5" onClick={() => router.push("/login")}>Log in</Button>
      </div>
    );
  }

  if (info.invite.status === "EXPIRED") {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
          <Clock className="h-6 w-6 text-amber-500" />
        </div>
        <h2 className="font-display text-xl font-bold text-ink-900">Invitation expired</h2>
        <p className="mt-2 text-sm text-ink-500">
          This link expired on {formatDate(info.invite.expiresAt)}. Ask {info.invitedBy ?? "your manager"} to re-send your invitation.
        </p>
        <Button variant="dark" className="mt-5" onClick={() => router.push("/login")}>Go to login</Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50">
          <CheckCircle2 className="h-6 w-6 text-green-600" />
        </div>
        <h2 className="font-display text-xl font-bold text-ink-900">You're in, {name.trim()}!</h2>
        <p className="mt-2 text-sm text-ink-500">Your staff account for {info.restaurant?.name} is live. Open your dashboard to start your shift.</p>
        <Button variant="dark" className="mt-5" onClick={() => router.push(ROLE_HOME.RESTAURANT_STAFF)}>Open staff dashboard</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5">
        <Badge tone="brand"><Mail className="h-3 w-3" /> Work invitation</Badge>
        <h2 className="mt-3 font-display text-2xl font-bold text-ink-900">Hi {info.staff.name},</h2>
        <p className="mt-1 text-sm text-ink-500">
          {info.invitedBy ?? "Your manager"} invited you to join <span className="font-bold text-ink-800">{info.restaurant?.name ?? "the team"}</span>
          {info.restaurant?.area ? ` in ${info.restaurant.area}${info.restaurant.city ? `, ${info.restaurant.city}` : ""}` : ""} as <span className="font-semibold text-brand-700">{info.staff.position}</span>.
        </p>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-ink-100 bg-ink-50/60 p-3 text-center">
        <div className="rounded-xl bg-white p-2 text-xs text-ink-500"><Phone className="mx-auto mb-1 h-4 w-4 text-brand-600" />{info.staff.phone}</div>
        <div className="rounded-xl bg-white p-2 text-xs text-ink-500"><Store className="mx-auto mb-1 h-4 w-4 text-brand-600" />{info.restaurant?.name ?? "Foodailo"}</div>
        <div className="rounded-xl bg-white p-2 text-xs text-ink-500"><MessageSquare className="mx-auto mb-1 h-4 w-4 text-brand-600" />{info.invite.channels.join(" + ") || "SMS"}</div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <Field label="Your name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Create your PIN" hint="4+ digits — you'll use it with your phone number to log in">
          <Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••" autoComplete="new-password" />
        </Field>
        <Field label="Confirm PIN">
          <Input type="password" inputMode="numeric" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••" />
        </Field>
        <Button type="submit" variant="dark" className="w-full" disabled={busy}>
          <ShieldCheck className="h-4 w-4" /> {busy ? "Activating…" : "Activate account"}
        </Button>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-ink-400">
          <UserRound className="h-3 w-3" /> Demo: link valid until {formatDate(info.invite.expiresAt)}. No real SMS is sent.
        </div>
      </form>
    </div>
  );
}

export default function ActivatePage() {
  const search = useSearchParams();
  const token = search.get("token") ?? "";
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" />
        </div>
        <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-2xl sm:p-8">
          <Suspense fallback={null}>
            {token ? (
              <ActivateForm key={token} token={token} />
            ) : (
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
                  <KeyRound className="h-6 w-6 text-amber-500" />
                </div>
                <h2 className="font-display text-xl font-bold text-ink-900">Missing invitation</h2>
                <p className="mt-2 text-sm text-ink-500">This link is missing its invitation code. Check the SMS/email or ask your manager to send it again.</p>
              </div>
            )}
          </Suspense>
        </div>
        <p className="mt-4 text-center text-xs text-ink-400">
          Joining Foodailo? <a href="/register/restaurant" className="font-semibold text-brand-700 hover:underline">Register your restaurant</a>
        </p>
      </div>
    </div>
  );
}