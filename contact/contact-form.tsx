"use client";

import * as React from "react";
import { Input, Textarea, Field, Select } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api/client";

export function ContactForm() {
  const { push } = useToast();
  const [f, setF] = React.useState({ name: "", email: "", phone: "", category: "General", message: "" });
  const [sending, setSending] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.name || !f.message) {
      push("Name and message are required.", "error");
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch<{ ticket: { id: string } }>("tickets", {
        method: "POST",
        body: JSON.stringify({
          customerName: f.name,
          category: f.category,
          subject: f.category,
          description: `${f.message}${f.email ? `\nReply to: ${f.email}` : ""}`,
        }),
      });
      push(`Ticket ${res.ticket.id} created — our team will reply within a few hours (demo).`);
      setF({ name: "", email: "", phone: "", category: "General", message: "" });
    } catch {
      push("Could not open the ticket (demo API).", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" />
        </Field>
        <Field label="Phone / email">
          <Input value={f.email || f.phone} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="+977 98... or you@email.com" />
        </Field>
      </div>
      <Field label="Topic">
        <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          {["General", "Order Support", "Restaurant SaaS", "Become a Rider", "Corporate Food", "Report an Issue"].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>
      <Field label="Message">
        <Textarea value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="How can we help?" />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-ink-400">We reply within a few hours, NPT.</p>
        <Button type="submit" disabled={sending}>{sending ? "Sending…" : "Send message"}</Button>
      </div>
    </form>
  );
}