"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { useToast } from "@/components/ui/toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { Bot, Send, TrendingUp, TrendingDown, Lightbulb, AlertTriangle, Sparkles, Snowflake, User } from "lucide-react";

interface Fact {
  label: string;
  value: string;
  tone: "pos" | "neg" | "neutral";
}

interface ChatAnswer {
  reply: string;
  facts: Fact[];
  chips: string[];
}

interface Insight {
  id: string;
  kind: "alert" | "tip" | "good";
  title: string;
  detail: string;
  chips: string[];
}

interface AssistData {
  insights: Insight[];
  delivery: { avgDeliveryTimeMin: number; cancellationRate: number; rating: number };
  foodCostPct: number;
}

interface Msg {
  id: string;
  role: "user" | "bot";
  text: string;
  facts?: Fact[];
  chips?: string[];
}

const GREETING: Msg = {
  id: "g0",
  role: "bot",
  text: "Namaste! I'm your Foodailo kitchen copilot. Ask me about today's sales, best sellers, food cost risks, reorders, wastage, reviews or live orders — I read the same in-memory data as your dashboard.",
  chips: ["How are sales this week?", "What's my best seller?", "Any food cost risks?", "What should I reorder?"],
};

const KIND_ICON: Record<Insight["kind"], React.ReactNode> = {
  alert: <AlertTriangle className="h-4 w-4" />,
  tip: <Lightbulb className="h-4 w-4" />,
  good: <TrendingUp className="h-4 w-4" />,
};

export function AssistantSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [assist, setAssist] = React.useState<AssistData | null>(null);
  const [msgs, setMsgs] = React.useState<Msg[]>([GREETING]);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const loadInsights = React.useCallback(() => {
    apiFetch<AssistData>(`restaurant/insights?restaurantId=${rid}`).then(setAssist).catch(() => push("Could not load insights.", "error"));
  }, [rid, push]);
  React.useEffect(() => { loadInsights(); }, [loadInsights]);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const ask = (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    const id = `m_${Date.now()}`;
    setMsgs((m) => [...m, { id, role: "user", text: clean }]);
    setInput("");
    setBusy(true);
    apiFetch<ChatAnswer>("restaurant/assistant/chat", { method: "POST", body: JSON.stringify({ restaurantId: rid, message: clean }) })
      .then((a) => setMsgs((m) => [...m, { id: `b${Date.now()}`, role: "bot", text: a.reply, facts: a.facts, chips: a.chips }]))
      .catch(() => setMsgs((m) => [...m, { id: `e${Date.now()}`, role: "bot", text: "Sorry — I couldn't reach the mock backend for that. Try again in a second." }]))
      .finally(() => setBusy(false));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Foodailo Assistant</h2>
          <p className="mt-0.5 text-xs text-ink-400">Ask questions in plain language — answers are computed live from this restaurant's in-memory store.</p>
        </div>
        <Badge tone="brand" outline className="gap-1"><Sparkles className="h-3 w-3" /> insights live</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Ask anything</CardTitle>
              <CardDescription>Plain language → real numbers from your orders, recipes and stock.</CardDescription>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Bot className="h-5 w-5" /></span>
          </CardHeader>
          <CardContent>
            <div ref={scrollRef} className="flex h-[420px] flex-col gap-3 overflow-y-auto pr-1">
              {msgs.map((m) => (
                <div key={m.id} className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}>
                  <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm", m.role === "user" ? "rounded-br-sm bg-ink-900 text-white" : "rounded-bl-sm border border-ink-100 bg-white text-ink-800")}>
                    <p className="whitespace-pre-wrap">{m.text}</p>
                    {m.facts && m.facts.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.facts.map((f) => (
                          <span key={f.label} className="rounded-lg bg-ink-100/80 px-2 py-1 text-[11px]">
                            <span className="text-ink-400">{f.label}: </span>
                            <b className={cn("text-ink-800", f.tone === "pos" && "text-green-700", f.tone === "neg" && "text-danger")}>{f.value}</b>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {m.role === "user" && <span className="mt-1 flex items-center gap-1 text-[10px] text-ink-400"><User className="h-3 w-3" /> you</span>}
                  {m.chips && m.chips.length > 0 && (
                    <div className="mt-1.5 flex max-w-[85%] flex-wrap gap-1.5">
                      {m.chips.map((c) => (
                        <button key={c} onClick={() => ask(c)} className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100">
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {busy && (
                <div className="flex items-center gap-2 text-xs text-ink-400">
                  <span className="flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${i * 120}ms` }} />
                    ))}
                  </span>
                  looking at your data…
                </div>
              )}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); ask(input); }}
              className="mt-3 flex items-center gap-2 rounded-2xl border border-ink-200 bg-white p-1.5 pl-3 focus-within:border-brand-400"
            >
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about sales, food cost, stock, reviews…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-400" />
              <button type="submit" disabled={busy || !input.trim()} className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-500 disabled:opacity-40">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Live pulse</CardTitle>
              <CardDescription>Computed on request — no guessing.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-2">
              <Pulse label="Food cost" value={`${assist?.foodCostPct.toFixed(1) ?? "—"}%`} tone={assist ? (assist.foodCostPct <= 38 ? "ok" : "bad") : "neutral"} icon={<Snowflake className="h-4 w-4" />} />
              <Pulse label="Delivery ETA" value={`${assist?.delivery.avgDeliveryTimeMin ?? "—"} min`} tone={assist ? (assist.delivery.avgDeliveryTimeMin >= 40 ? "bad" : "ok") : "neutral"} icon={<TrendingDown className="h-4 w-4" />} />
              <Pulse label="Rating" value={assist ? `${assist.delivery.rating.toFixed(1)}★` : "—"} tone={assist ? (assist.delivery.rating >= 4 ? "ok" : "bad") : "neutral"} icon={<Sparkles className="h-4 w-4" />} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Insights & recommendations</CardTitle>
              <CardDescription>Anomaly detection across sales, cost, stock, delivery and reviews.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!assist ? (
                <Skeleton className="h-24 w-full" />
              ) : (
                assist.insights.map((ins) => (
                  <div key={ins.id} className={cn("rounded-xl border p-3", ins.kind === "alert" ? "border-amber-200 bg-amber-50/60" : ins.kind === "good" ? "border-green-200 bg-green-50/60" : "border-ink-100 bg-ink-50/50")}>
                    <div className="flex items-start gap-2">
                      <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg", ins.kind === "alert" ? "bg-amber-100 text-amber-700" : ins.kind === "good" ? "bg-green-100 text-green-700" : "bg-brand-50 text-brand-600")}>{KIND_ICON[ins.kind]}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink-900">{ins.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{ins.detail}</p>
                        {ins.chips[0] && (
                          <button onClick={() => ask(ins.chips[0])} className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-500">
                            <Sparkles className="h-3 w-3" /> {ins.chips[0]}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <p className="rounded-xl bg-ink-50 px-3 py-2.5 text-[11px] leading-relaxed text-ink-400">
            Demo note: the assistant runs deterministic intent rules over the in-memory store — no external model is called. In production this binds to the foodailo-agent with tool calls into Postgres and the same APIs.
          </p>
        </div>
      </div>
    </div>
  );
}

function Pulse({ label, value, tone, icon }: { label: string; value: string; tone: "ok" | "bad" | "neutral"; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-ink-100 p-2.5 text-center">
      <span className={cn("mx-auto flex h-8 w-8 items-center justify-center rounded-lg", tone === "ok" ? "bg-green-50 text-green-700" : tone === "bad" ? "bg-red-50 text-danger" : "bg-brand-50 text-brand-600")}>{icon}</span>
      <p className="mt-1.5 truncate font-display text-base font-bold text-ink-900">{value}</p>
      <p className="truncate text-[10px] uppercase tracking-wide text-ink-400">{label}</p>
    </div>
  );
}