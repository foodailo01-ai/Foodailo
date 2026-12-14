"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Field, Select } from "@/components/ui/forms";
import { Badge } from "@/components/ui/misc";
import { useToast } from "@/components/ui/toast";
import { ChevronLeft, ChevronRight, Check, Building2, User, MapPin, FileCheck, Landmark, Image, Utensils, Bike, ShieldCheck, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "business", label: "Business", icon: Building2, hint: "Name, type, contact & pan" },
  { id: "owner", label: "Owner", icon: User, hint: "Owner details & KYC" },
  { id: "location", label: "Location", icon: MapPin, hint: "City, area & delivery radius" },
  { id: "documents", label: "Documents", icon: FileCheck, hint: "Registrations & licences" },
  { id: "bank", label: "Bank", icon: Landmark, hint: "Settlement account" },
  { id: "images", label: "Photos", icon: Image, hint: "Cover photo & logo placeholders" },
  { id: "menu", label: "Menu", icon: Utensils, hint: "Categories & first items" },
  { id: "delivery", label: "Delivery", icon: Bike, hint: "Zones, fees & timing" },
  { id: "verify", label: "Verification", icon: ShieldCheck, hint: "Review before submit" },
  { id: "approval", label: "Approval", icon: PartyPopper, hint: "Done — under review" },
];

export function Onboarding() {
  const { push } = useToast();
  const [step, setStep] = React.useState(0);
  const [submitted, setSubmitted] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [form, setForm] = React.useState({
    businessName: "",
    type: "Restaurant",
    contactPhone: "",
    email: "",
    ownerName: "",
    ownerPhone: "",
    city: "Lalitpur",
    area: "",
    pan: "",
    menuItems: "",
    deliveryFee: "40",
    minOrder: "200",
    avgPrepMin: "30",
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const canContinue = step === 0 ? form.businessName : step === 1 ? form.ownerName && form.ownerPhone : step === 2 ? form.area : true;

  const submit = async () => {
    if (!form.businessName || !form.contactPhone) {
      push("Business name and contact phone are required.", "error");
      setStep(0);
      return;
    }
    setSending(true);
    try {
      const { user } = await apiFetch<{ user: any }>("auth/register", {
        method: "POST",
        body: JSON.stringify({ name: form.businessName, phone: form.contactPhone, role: "RESTAURANT_OWNER" }),
      });
      setSending(false);
      setSubmitted(true);
      push(`Application recorded for ${form.businessName}. A verification team reviews it (demo).`);
      window.localStorage.setItem("fa_onboarding_user", JSON.stringify(user));
    } catch {
      setSending(false);
      push("Could not submit registration.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-8 text-center">
          <p className="eyebrow">Restaurant onboarding</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-900">Bring your restaurant to Foodailo</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-500">
            Ten steps. Demo backend writes a join application and registers the owner account. In production this goes to
            KYC + document verification.
          </p>
        </div>

        {/* Stepper */}
        <div className="mb-8 flex items-center gap-1 overflow-x-auto pb-2">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex shrink-0 items-center">
              <button
                onClick={() => !submitted && i < step && setStep(i)}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors",
                  i < step ? "border-success bg-success text-white" : i === step ? "border-brand-600 bg-brand-600 text-white" : "border-ink-200 bg-white text-ink-400",
                  !submitted && i < step && "cursor-pointer hover:border-brand-400",
                )}
                title={s.hint}
              >
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </button>
              {i < STEPS.length - 1 && <span className={cn("mx-1 h-0.5 w-6 sm:w-10", i < step ? "bg-success" : "bg-ink-200")} />}
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-card sm:p-8">
          {submitted ? (
            <Approved business={form.businessName} />
          ) : (
            <>
              <StepHead step={STEPS[step]} />
              <div className="mt-6">
                {step === 0 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Business name *"><Input value={form.businessName} onChange={set("businessName")} placeholder="e.g. Sankhamul Kitchen" /></Field>
                      <Field label="Business type">
                        <Select value={form.type} onChange={set("type")}>
                          {["Restaurant", "Cloud Kitchen", "Cafe", "Fast Food", "Bakery"].map((t) => <option key={t}>{t}</option>)}
                        </Select>
                      </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Contact phone *"><Input value={form.contactPhone} onChange={set("contactPhone")} placeholder="+977 98…" /></Field>
                      <Field label="Email"><Input value={form.email} onChange={set("email")} placeholder="orders@business.com" /></Field>
                    </div>
                    <Field label="PAN number"><Input value={form.pan} onChange={set("pan")} placeholder="123456789 (demo)" /></Field>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Owner full name *"><Input value={form.ownerName} onChange={set("ownerName")} placeholder="As per citizenship" /></Field>
                      <Field label="Owner phone *"><Input value={form.ownerPhone} onChange={set("ownerPhone")} placeholder="+977 98…" /></Field>
                    </div>
                    <p className="rounded-xl bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
                      KYC (citizenship/passport verification) runs on the production auth provider. Demo skips document upload.
                    </p>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="City">
                        <Select value={form.city} onChange={set("city")}>
                          {["Lalitpur", "Kathmandu", "Bhaktapur", "Pokhara", "Chitwan"].map((c) => <option key={c}>{c}</option>)}
                        </Select>
                      </Field>
                      <Field label="Area / street *"><Input value={form.area} onChange={set("area")} placeholder="Sankhamul, Kumaripati…" /></Field>
                    </div>
                    <Field label="Delivery radius (km)"><Input defaultValue="5" /></Field>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-3">
                    {[
                      { name: "PAN registration", ok: true },
                      { name: "Municipality trade licence", ok: false },
                      { name: "FSSAI / health certificate", ok: false },
                      { name: "NID of owner (KYC)", ok: false },
                      { name: "Bank statement (settlement)", ok: false },
                    ].map((d) => (
                      <div key={d.name} className="flex items-center justify-between rounded-xl border border-ink-100 px-4 py-3">
                        <span className="text-sm font-medium text-ink-800">{d.name}</span>
                        {d.ok ? <Badge tone="success"><Check className="h-3 w-3" /> Provided</Badge> : <Badge tone="warning">Pending</Badge>}
                      </div>
                    ))}
                    <p className="text-xs text-ink-400">Demo: documents are simulated. Production uploads to secure storage with signed URLs.</p>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-4">
                    <Field label="Account holder name"><Input placeholder="As per bank account" /></Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Bank"><Select><option>Global IME Bank</option><option>NMB Bank</option><option>Prabhu Bank</option><option>NIC Asia</option></Select></Field>
                      <Field label="Account number"><Input placeholder="0000 0000 0000 0" /></Field>
                    </div>
                    <Field label="Branch"><Input placeholder="Patan Branch" /></Field>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Cover photo"><Input placeholder="Drop a cover image (demo)" /></Field>
                      <Field label="Logo"><Input placeholder="Drop a logo (demo)" /></Field>
                    </div>
                    <div className="flex items-center justify-center rounded-2xl border border-dashed border-brand-300 bg-brand-50/40 py-12 text-center">
                      <p className="text-sm text-ink-500">🖼️ Image placeholders — production stores photography in S3/Supabase with CDN.</p>
                    </div>
                  </div>
                )}

                {step === 6 && (
                  <div className="space-y-4">
                    <Field label="Paste your menu items"><Textarea rows={5} value={form.menuItems} onChange={set("menuItems")} placeholder={"Momo, Jhol, 180\nMomo, Fried, 200\nBurger, Classic Chicken, 280"} /></Field>
                    <div className="flex flex-wrap gap-2">
                      {["Momo", "Burgers", "Biryani", "Thakali", "Drinks"].map((c) => <Badge key={c} tone="brand">{c}</Badge>)}
                      <Badge tone="neutral">+ add category</Badge>
                    </div>
                  </div>
                )}

                {step === 7 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label="Delivery fee (Rs)"><Input type="number" value={form.deliveryFee} onChange={set("deliveryFee")} /></Field>
                      <Field label="Min order (Rs)"><Input type="number" value={form.minOrder} onChange={set("minOrder")} /></Field>
                      <Field label="Avg prep (min)"><Input type="number" value={form.avgPrepMin} onChange={set("avgPrepMin")} /></Field>
                    </div>
                    <p className="rounded-xl bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
                      Zones are auto-derived from your area + radius. Free-delivery threshold and commission are negotiated
                      in the contract step of production onboarding.
                    </p>
                  </div>
                )}

                {step === 8 && (
                  <div className="space-y-3 rounded-2xl border border-ink-100 bg-cream/60 p-5">
                    <h4 className="font-semibold text-ink-900">Review your application</h4>
                    {[
                      ["Business", form.businessName || "—"],
                      ["Type", form.type],
                      ["Contact", `${form.contactPhone}${form.email ? ` · ${form.email}` : ""}`],
                      ["Owner", `${form.ownerName || "—"} · ${form.ownerPhone || "—"}`],
                      ["Location", `${form.area || "—"}, ${form.city}`],
                      ["Delivery", `Rs. ${form.deliveryFee} fee · min Rs. ${form.minOrder} · ${form.avgPrepMin} min prep`],
                    ].map(([k, v]) => (
                      <p key={k} className="flex justify-between gap-4 text-sm">
                        <span className="text-ink-400">{k}</span>
                        <span className="text-right font-medium text-ink-800">{v}</span>
                      </p>
                    ))}
                  </div>
                )}

                {step === 9 && (
                  <div className="py-4 text-center">
                    <p className="text-sm text-ink-500">
                      You're at the final step. Submitting registers the owner account via <code className="font-mono text-xs">POST /api/auth/register</code> and
                      creates a join application in the admin funnel.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-8 flex items-center justify-between">
                <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                  <ChevronLeft className="mr-1 h-4 w-4" /> Back
                </Button>
                {step === STEPS.length - 1 ? (
                  <Button onClick={submit} disabled={sending}>
                    {sending ? "Submitting…" : "Submit application"} <Check className="ml-1 h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} disabled={!canContinue}>
                    Continue <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-ink-400">
          Step {Math.min(step + 1, STEPS.length)} of {STEPS.length} · {STEPS[step].hint}
        </p>
      </div>
    </div>
  );
}

function StepHead({ step }: { step: (typeof STEPS)[number] }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <step.icon className="h-5 w-5" />
      </span>
      <div>
        <h2 className="font-display text-lg font-bold text-ink-900">{step.label}</h2>
        <p className="text-xs text-ink-400">{step.hint}</p>
      </div>
    </div>
  );
}

function Approved({ business }: { business: string }) {
  return (
    <div className="py-8 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50"><PartyPopper className="h-8 w-8 text-success" /></span>
      <h2 className="mt-4 font-display text-2xl font-bold text-ink-900">Application submitted!</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-500">
        <strong>{business}</strong> is now <Badge tone="warning" className="align-middle">UNDER_REVIEW</Badge> in the admin funnel.
        You'll be notified when documents clear (demo).
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button href="/login?role=RESTAURANT_OWNER">Open restaurant dashboard</Button>
        <Button variant="outline" href="/order">Browse the marketplace</Button>
      </div>
    </div>
  );
}