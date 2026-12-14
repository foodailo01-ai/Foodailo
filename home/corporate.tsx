import { Section, SectionHeading } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/misc";
import { Briefcase, Wallet, Calendar, Users, FileText, Coffee } from "lucide-react";

const FEATURES = [
  { icon: Users, title: "Employee accounts", desc: "Each teammate gets their own ordering profile." },
  { icon: Wallet, title: "Company food budget", desc: "A monthly budget with per-day meal limits." },
  { icon: Briefcase, title: "Restaurant restrictions", desc: "Limit choices to approved vendors." },
  { icon: Calendar, title: "Scheduled & group orders", desc: "Team lunches, meeting orders, event catering." },
  { icon: FileText, title: "Monthly invoices", desc: "One monthly bill, clean records, admin approval." },
  { icon: Coffee, title: "Admin control", desc: "Approvals, policy and spend reports in one place." },
];

export function Corporate() {
  return (
    <Section id="corporate" className="bg-cream">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Foodailo Corporate"
            title="Simplify food for your entire office."
            description="Give employees great meal options under a clear budget. Your team orders, you set the rules, and one invoice arrives every month."
          />
          <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <f.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink-900">{f.title}</p>
                  <p className="mt-0.5 text-xs text-ink-500">{f.desc}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/login?role=CORPORATE_ADMIN" size="lg">
              Create Corporate Account
            </Button>
            <Button href="/corporate" variant="outline" size="lg">
              Corporate details
            </Button>
          </div>
        </div>

        <div className="rounded-3xl border border-ink-100 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-lg font-bold text-ink-900">Nepal Digital Pvt Ltd</p>
              <p className="text-xs text-ink-400">Corporate dashboard — demo</p>
            </div>
            <Badge tone="brand">ACTIVE</Badge>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              { label: "Employees", value: "42" },
              { label: "Orders this month", value: "318" },
              { label: "Budget used", value: "78%" },
              { label: "Avg. meal cost", value: "Rs. 421" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-cream p-3.5">
                <p className="text-xs text-ink-500">{s.label}</p>
                <p className="mt-1 font-display text-xl font-bold text-ink-900">{s.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-ink-100 p-3.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-ink-700">Pending approvals</span>
              <Badge tone="warning">4</Badge>
            </div>
            <div className="mt-2.5 space-y-2">
              {["Team lunch — Patan Burger Hub", "Meeting snacks — Foodailo Kitchen", "Event catering (Friday)"].map((p) => (
                <div key={p} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-xs">
                  <span className="font-medium text-ink-700">{p}</span>
                  <span className="text-ink-400">Awaiting</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}