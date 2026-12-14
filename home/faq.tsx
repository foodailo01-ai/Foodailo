"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { FAQS } from "@/lib/content";
import { cn } from "@/lib/utils";

export function FaqAccordion() {
  const [open, setOpen] = React.useState<number | null>(0);
  return (
    <div className="mx-auto max-w-3xl divide-y divide-ink-100 rounded-2xl border border-ink-100 bg-white shadow-card">
      {FAQS.map((f, i) => (
        <div key={f.q}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <span className="font-semibold text-ink-900">{f.q}</span>
            <ChevronDown className={cn("h-5 w-5 shrink-0 text-ink-400 transition-transform", open === i && "rotate-180 text-brand-600")} />
          </button>
          <div className={cn("grid transition-all", open === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
            <div className="overflow-hidden">
              <p className="px-5 pb-5 text-sm leading-relaxed text-ink-500">{f.a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}