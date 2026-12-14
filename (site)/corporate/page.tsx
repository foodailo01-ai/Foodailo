import type { Metadata } from "next";
import { Corporate } from "@/components/home/corporate";
import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Building2, GraduationCap, FileText } from "lucide-react";

export const metadata: Metadata = { title: "Foodailo Corporate" };

const STEPS = ["Create account", "Set food policy", "Employees order", "Admin approval", "Monthly billing"];

export default function CorporatePage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">Foodailo Corporate</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Simplify food for your entire office.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Employee accounts, company budgets, daily meal limits, scheduled lunches, event catering and one monthly
            invoice. Corporate food, managed properly.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button href="/login?role=CORPORATE_ADMIN" size="lg">Create Corporate Account</Button>
            <Button href="/login?role=CORPORATE_ADMIN" size="lg" variant="outline">Demo Corporate Login</Button>
          </div>
        </div>
      </section>

      <Corporate />

      <Section id="flow">
        <SectionHeading
          eyebrow="How it works"
          title="From signup to monthly billing"
        />
        <div className="mx-auto mt-10 flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-3 sm:flex-col sm:text-center">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display text-sm font-bold text-white">{i + 1}</span>
              <p className="text-sm font-semibold text-ink-800">{s}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="enterprise" className="bg-ink-900 text-white">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Badge tone="dark" className="mb-4 border-brand-500/40 bg-brand-500/10 text-brand-300">Enterprise</Badge>
            <h2 className="h-display text-3xl text-white sm:text-4xl">Food for teams, factories & campuses</h2>
            <p className="mt-4 max-w-xl text-ink-300">
              Multi-location companies, factories, hostels and events get custom meal policies, dedicated support and a
              corporate wallet with invoices that accounting actually enjoys.
            </p>
            <div className="mt-7">
              <Button href="/contact" size="lg" variant="outline" className="border-white/20 bg-transparent text-white hover:bg-white/10">
                Talk to Corporate Sales
              </Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: Building2, title: "Budgets", desc: "Company wallet with clear spend rules." },
              { icon: GraduationCap, title: "Policies", desc: "Limits, schedules, restaurant restrictions." },
              { icon: FileText, title: "Invoices", desc: "One monthly bill, clean records." },
            ].map((c) => (
              <div key={c.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <c.icon className="mb-3 h-5 w-5 text-brand-400" />
                <p className="font-semibold text-white">{c.title}</p>
                <p className="mt-1 text-xs text-ink-300">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}