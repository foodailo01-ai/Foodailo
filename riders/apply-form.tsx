"use client";

import * as React from "react";
import { Input, Textarea, Field, Select } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api/client";
import { CheckCircle2 } from "lucide-react";

const CITIES = ["Kathmandu", "Lalitpur", "Bhaktapur", "Pokhara", "Biratnagar", "Butwal", "Chitwan", "Dharan"];
const VEHICLES = ["Scooter", "Motorbike", "E-bicycle", "Cycle"];

export function RiderApplyForm() {
  const { push } = useToast();
  const [f, setF] = React.useState({ fullName: "", phone: "", city: "Kathmandu", vehicleType: "Motorbike", note: "" });
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState<{ id: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.fullName || !f.phone || !f.city) {
      push("Full name, phone and city are required.", "error");
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch<{ application: { id: string } }>("rider/applications", {
        method: "POST",
        body: JSON.stringify({ ...f, note: f.note || undefined }),
      });
      setDone(res.application);
      push("Application submitted — Foodailo reviews it in 48 hours.");
    } catch {
      push("Could not submit the application (demo API).", "error");
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-3xl border border-green-100 bg-white p-8 text-center shadow-card">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50"><CheckCircle2 className="h-8 w-8 text-success" /></span>
        <h3 className="mt-4 font-display text-xl font-bold text-ink-900">Application received</h3>
        <p className="mt-2 text-sm text-ink-500">
          Your application <span className="font-mono font-bold text-brand-700">{done.id}</span> is <span className="font-semibold">PENDING</span>.
          Foodailo reviews it (demo: see it in Admin → Rider Apps), then walks you through onboarding steps 1–10.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-ink-100 bg-white p-6 shadow-card sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <Input value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} placeholder="Your name" />
        </Field>
        <Field label="Phone">
          <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+977 98…" />
        </Field>
        <Field label="City">
          <Select value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Vehicle">
          <Select value={f.vehicleType} onChange={(e) => setF({ ...f, vehicleType: e.target.value })}>
            {VEHICLES.map((v) => <option key={v}>{v}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Anything we should know? (optional)">
        <Textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} rows={2} placeholder="Vehicle details, availability, previous delivery experience…" />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-ink-400">Creates a real record via <code className="font-mono">POST /api/rider/applications</code>.</p>
        <Button type="submit" disabled={sending}>{sending ? "Submitting…" : "Apply to deliver"}</Button>
      </div>
    </form>
  );
}