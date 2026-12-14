import type { Metadata } from "next";
import { Section, SectionHeading } from "@/components/site/section";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactForm } from "@/components/contact/contact-form";
import { Badge } from "@/components/ui/misc";
import { Mail, Phone, MapPin, Clock } from "lucide-react";

export const metadata: Metadata = { title: "Contact Foodailo" };

export default function ContactPage() {
  return (
    <>
      <section className="bg-cream">
        <div className="container-x py-16 text-center sm:py-20">
          <Badge tone="brand" className="mb-4">Support tickets, live chat, phone</Badge>
          <h1 className="h-display text-4xl sm:text-5xl">Talk to Foodailo</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-500 sm:text-lg">
            Order or payment issue, restaurant question, rider support or a corporate proposal — there's a channel for you.
          </p>
        </div>
      </section>

      <Section>
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <SectionHeading align="left" eyebrow="Contact channels" title="Get the right support" />
            <div className="mt-6 space-y-3">
              {[
                { icon: Phone, label: "Phone", value: "+977 9800-000-000", note: "9am – 9pm NPT (orders)" },
                { icon: Mail, label: "Email", value: "hello@foodailo.test", note: "All business inquiries" },
                { icon: MapPin, label: "HQ", value: "Lalitpur, Nepal", note: "Platform HQ" },
                { icon: Clock, label: "Support tickets", value: "via dashboard", note: "Tracked, assigned, resolved" },
              ].map((c) => (
                <div key={c.label} className="flex items-start gap-3 rounded-2xl border border-ink-100 bg-white p-4 shadow-card">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <c.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink-900">{c.label}</p>
                    <p className="text-sm text-ink-700">{c.value}</p>
                    <p className="text-xs text-ink-400">{c.note}</p>
                  </div>
                </div>
              ))}
            </div>
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Ticket categories</CardTitle>
                <CardDescription>When you log support, you can pick:</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {["Order", "Payment", "Restaurant", "Rider", "Refund", "Account", "Technical", "Other"].map((c) => (
                    <Badge key={c} tone="neutral">{c}</Badge>
                  ))}
                </div>
                <p className="mt-3 text-xs text-ink-400">
                  Ticket statuses: Open → Assigned → In Progress → Waiting → Resolved → Closed.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Send us a message</CardTitle>
              <CardDescription>Demo form — in production it opens a support ticket and notifies the right team.</CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </div>
      </Section>
    </>
  );
}