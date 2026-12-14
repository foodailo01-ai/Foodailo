"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Input, Field } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Logo } from "@/components/ui/logo";
import { useToast } from "@/components/ui/toast";
import { apiFetch, passwordLogin, storeClientSession, ROLE_HOME } from "@/lib/api/client";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Building2,
  ChefHat,
  ClipboardList,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  UserRound,
  Wallet,
} from "lucide-react";

type Persona = {
  key: string;
  label: string;
  name: string;
  email: string;
  blurb: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
};

const PERSONAS: Persona[] = [
  {
    key: "customer",
    label: "Customer",
    name: "Demo Customer",
    email: "demo.customer@foodailo.test",
    blurb: "Order, track & earn points",
    icon: ShoppingBag,
    accent: "bg-emerald-50 text-emerald-700",
  },
  {
    key: "owner",
    label: "Restaurant Owner",
    name: "Demo Restaurant Owner",
    email: "demo.owner@foodailo.test",
    blurb: "Full restaurant operating system",
    icon: Store,
    accent: "bg-brand-50 text-brand-700",
  },
  {
    key: "manager",
    label: "Manager",
    name: "Sita Adhikari",
    email: "sita@foodailokitchen.demo",
    blurb: "Operations & team oversight",
    icon: ClipboardList,
    accent: "bg-violet-50 text-violet-700",
  },
  {
    key: "cook",
    label: "Head Cook",
    name: "Krishna Maharjan",
    email: "krishna@foodailokitchen.demo",
    blurb: "Kitchen display & order flow",
    icon: ChefHat,
    accent: "bg-amber-50 text-amber-700",
  },
  {
    key: "rider",
    label: "Rider",
    name: "Demo Rider",
    email: "demo.rider@foodailo.test",
    blurb: "Deliveries, earnings & payouts",
    icon: Bike,
    accent: "bg-sky-50 text-sky-700",
  },
  {
    key: "corporate",
    label: "Corporate Admin",
    name: "Demo Corporate Admin",
    email: "demo.corporate@foodailo.test",
    blurb: "Office meals, employees & invoices",
    icon: Building2,
    accent: "bg-indigo-50 text-indigo-700",
  },
  {
    key: "admin",
    label: "Foodailo Admin",
    name: "Foodailo Admin",
    email: "admin@foodailo.test",
    blurb: "Marketplace, finance & support",
    icon: ShieldCheck,
    accent: "bg-rose-50 text-rose-700",
  },
  {
    key: "staff",
    label: "Cashier",
    name: "Ramesh Basnet",
    email: "ramesh@foodailokitchen.demo",
    blurb: "POS, tables & attendance",
    icon: UserRound,
    accent: "bg-cyan-50 text-cyan-700",
  },
];

const HIGHLIGHTS = [
  { icon: ShoppingBag, title: "Customers", text: "Order, track and earn loyalty points." },
  { icon: Store, title: "Restaurants", text: "POS, kitchen, inventory, finance and growth." },
  { icon: Bike, title: "Riders", text: "Accept deliveries and track daily earnings." },
  { icon: Building2, title: "Corporate", text: "Meal programs and invoices for whole teams." },
];

function safeNext(raw: string | null) {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { push } = useToast();
  const [mode, setMode] = React.useState<"login" | "signup">(searchParams.get("mode") === "signup" ? "signup" : "login");
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");

  React.useEffect(() => {
    if (searchParams.get("mode") === "signup") setMode("signup");
    if (searchParams.get("mode") === "login") setMode("login");
  }, [searchParams]);

  const destination = (role: Role) => safeNext(searchParams.get("next")) ?? ROLE_HOME[role];

  const signInAs = async (persona: Persona) => {
    setError(null);
    setBusy(persona.key);
    try {
      const { user } = await passwordLogin(persona.email, "demo");
      storeClientSession(user);
      push(`Welcome, ${user.name.split(" ")[0]} — demo session ready`);
      router.push(destination(user.role));
    } catch {
      setError("That demo account could not be opened. Please try another role.");
      setBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier) {
      setError("Enter a mobile number or email to log in.");
      return;
    }
    setBusy("credentials");
    try {
      const { user } = await passwordLogin(identifier.trim(), password || "demo");
      storeClientSession(user);
      push(`Welcome back, ${user.name}`);
      router.push(destination(user.role));
    } catch {
      setError("No demo account matches that email or mobile number.");
      setBusy(null);
    }
  };

  const signup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const fullName = name.trim();
    const normPhone = phone.replace(/\s+/g, "");
    if (!fullName) {
      setError("Enter your full name to create an account.");
      return;
    }
    if (!/^\+?\d{7,15}$/.test(normPhone)) {
      setError("Enter a valid mobile number, for example +977 98XXXXXXXX.");
      return;
    }
    setBusy("signup");
    try {
      const { user } = await apiFetch<{ user: { id: string; name: string; role: string } }>("auth/register", {
        method: "POST",
        body: JSON.stringify({ name: fullName, phone: normPhone, role: "CUSTOMER" }),
      });
      storeClientSession({ id: user.id, name: user.name, role: user.role as never, email: null, phone: normPhone, avatarColor: "#FF6B00", active: true, createdAt: new Date().toISOString() });
      push(`Welcome to Foodailo, ${user.name.split(" ")[0]}!`);
      router.push(ROLE_HOME[user.role as keyof typeof ROLE_HOME]);
    } catch {
      setError("Could not create the account. Please try again.");
      setBusy(null);
    }
  };

  const TABS: { key: "login" | "signup"; label: string }[] = [
    { key: "login", label: "Sign in" },
    { key: "signup", label: "Create account" },
  ];

  return (
    <main className="min-h-screen bg-cream">
      <div className="container-x py-6 sm:py-10">
        <div className="flex items-center justify-between">
          <Logo size="md" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink-600 transition-colors hover:bg-white hover:text-ink-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to site
          </Link>
        </div>

        <div className="mt-6 grid items-stretch gap-6 lg:mt-10 lg:grid-cols-[1.02fr_1fr] lg:gap-8">
          {/* Brand / demo context panel */}
          <aside className="relative hidden overflow-hidden rounded-3xl bg-ink-900 p-8 text-white shadow-2xl lg:flex lg:flex-col xl:p-10">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-500/25 blur-3xl" />
              <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-brand-600/15 blur-3xl" />
            </div>

            <div className="relative">
              <Badge tone="brand" className="border-white/15 bg-white/10 text-brand-200">
                <Sparkles className="h-3.5 w-3.5" />
                Interactive product demo
              </Badge>
              <h1 className="mt-6 font-display text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
                One platform for every side of food.
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-300">
                Explore the customer app, restaurant OS, rider workspace and Foodailo admin console with realistic demo data.
              </p>

              <div className="mt-8 space-y-3.5">
                {HIGHLIGHTS.map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-brand-300 ring-1 ring-white/10">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{item.title}</p>
                      <p className="text-xs leading-relaxed text-ink-300">{item.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
              {[
                { value: "8", label: "Restaurants" },
                { value: "3,388", label: "Orders" },
                { value: "8", label: "Demo roles" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-xl font-bold text-white">{stat.value}</p>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{stat.label}</p>
                </div>
              ))}
            </div>

            <p className="relative mt-6 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-[11px] leading-relaxed text-ink-300 ring-1 ring-white/10">
              <Wallet className="h-4 w-4 shrink-0 text-brand-300" />
              Demo data is generated in memory and resets when the server restarts.
            </p>
          </aside>

          {/* Auth card */}
          <section className="rounded-3xl border border-ink-100 bg-white p-5 shadow-xl sm:p-7">
            <div className="lg:hidden">
              <Badge tone="brand">
                <Sparkles className="h-3 w-3" /> Interactive demo
              </Badge>
              <h1 className="mt-3 font-display text-2xl font-bold text-ink-900">Sign in to Foodailo</h1>
              <p className="mt-1 text-sm text-ink-500">Pick a demo role to explore instantly — no password needed.</p>
            </div>
            <div className="hidden lg:block">
              <h2 className="font-display text-2xl font-bold text-ink-900">Choose a demo workspace</h2>
              <p className="mt-1 text-sm text-ink-500">One click opens the role with realistic data already loaded.</p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PERSONAS.map((persona) => {
                const Icon = persona.icon;
                const loading = busy === persona.key;
                return (
                  <button
                    key={persona.key}
                    type="button"
                    onClick={() => signInAs(persona)}
                    disabled={busy !== null}
                    className={cn(
                      "group flex items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 text-left transition-all",
                      "hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md focus-visible:border-brand-400",
                      "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
                    )}
                  >
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", persona.accent)}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink-900">{persona.label}</span>
                      <span className="block truncate text-[11px] text-ink-500">{persona.blurb}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
                  </button>
                );
              })}
            </div>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-ink-100" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">or use credentials</span>
              <span className="h-px flex-1 bg-ink-100" />
            </div>

            <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-ink-50 p-1">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setMode(t.key);
                    setError(null);
                  }}
                  className={cn(
                    "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                    mode === t.key ? "bg-white text-brand-800 shadow-sm" : "text-ink-500 hover:text-ink-700",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {error && (
              <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)} className="shrink-0 rounded p-0.5 text-red-500 hover:bg-red-100 hover:text-red-700" aria-label="Dismiss message">
                  ×
                </button>
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={submit} className="space-y-4">
                <Field label="Mobile number or email">
                  <Input
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="demo.customer@foodailo.test"
                    autoComplete="username"
                    inputMode="email"
                  />
                </Field>
                <Field label="Password" hint="Any password works in this demo.">
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="demo"
                      autoComplete="current-password"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink-400 transition-colors hover:text-ink-700"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>
                <Button type="submit" variant="dark" className="w-full" disabled={busy !== null}>
                  {busy === "credentials" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                    </>
                  ) : (
                    <>
                      Sign in <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={signup} className="space-y-4">
                <Field label="Full name">
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ashim Shrestha" autoComplete="name" />
                </Field>
                <Field label="Mobile number">
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+977 98XXXXXXXX" inputMode="tel" autoComplete="tel" />
                </Field>
                <Button type="submit" variant="dark" className="w-full" disabled={busy !== null}>
                  {busy === "signup" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
                    </>
                  ) : (
                    <>
                      Create account <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <p className="text-center text-[11px] text-ink-500">
                  Demo mock auth — no OTP or card required. You&apos;ll be signed in as a customer.
                </p>
              </form>
            )}

            <p className="mt-5 rounded-xl border border-ink-100 bg-ink-50/70 px-3 py-2.5 text-center text-[11px] leading-relaxed text-ink-500">
              Demo sessions use secure httpOnly cookies. In production this would connect to Supabase or Auth.js.
            </p>
          </section>
        </div>

        <p className="mt-5 text-center text-xs text-ink-500">
          New restaurant?{" "}
          <Link href="/register/restaurant" className="font-semibold text-brand-900 hover:underline">
            Register your restaurant
          </Link>{" "}
          or{" "}
          <Link href="/order" className="font-semibold text-brand-900 hover:underline">
            order food
          </Link>{" "}
          without an account.
        </p>
      </div>
    </main>
  );
}
