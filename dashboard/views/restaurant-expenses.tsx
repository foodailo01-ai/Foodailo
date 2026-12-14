"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatNepaliRupees, timeAgo } from "@/lib/utils";
import { buildReportPdf, downloadPdf } from "@/lib/pdf";
import {
  Receipt, Plus, TrendingDown, PiggyBank, Repeat, Settings2, X, Lock, FileDown
} from "lucide-react";
import { EXPENSE_CATEGORIES } from "@/lib/types";

interface Expense {
  id: string;
  restaurantId: string;
  category: string;
  title: string;
  amount: number;
  at: string;
  recurring: boolean;
}

interface Summary {
  monthTotal: number;
  avgDaily: number;
  largestCategory: { category: string; total: number; pct: number } | null;
  recurring: number;
  byCategory: { category: string; total: number; count: number }[];
  count: number;
}

const CATEGORY_TONE: Record<string, "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark"> = {
  Rent: "dark",
  Electricity: "warning",
  Gas: "warning",
  Salary: "brand",
  Packaging: "warning",
  Ingredients: "success",
  Marketing: "info",
  Maintenance: "danger",
  Other: "neutral",
};

const CATEGORY_COLOR: Record<string, string> = {
  Rent: "#334155",
  Electricity: "#F59E0B",
  Gas: "#EA580C",
  Salary: "#6D28D9",
  Packaging: "#0EA5E9",
  Ingredients: "#16A34A",
  Marketing: "#DB2777",
  Maintenance: "#DC2626",
  Other: "#64748B",
};

const PALETTE = ["#334155", "#6D28D9", "#16A34A", "#F59E0B", "#0EA5E9", "#DC2626", "#0891B2", "#DB2777", "#64748B", "#CA8A04"];

function colorFor(category: string): string {
  if (CATEGORY_COLOR[category]) return CATEGORY_COLOR[category];
  let h = 0;
  for (let i = 0; i < category.length; i++) h = (h * 31 + category.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function toneFor(category: string): "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark" {
  return CATEGORY_TONE[category] ?? "info";
}

export function ExpensesSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<{ expenses: Expense[]; summary: Summary; categories: string[] } | null>(null);
  const [add, setAdd] = React.useState(false);
  const [manage, setManage] = React.useState(false);

  const load = React.useCallback(() => {
    apiFetch<{ expenses: Expense[]; summary: Summary; categories: string[] }>(`restaurant/expenses?restaurantId=${rid}`)
      .then(setData)
      .catch(() => push("Failed to load expenses.", "error"));
  }, [rid, push]);

  React.useEffect(() => { load(); }, [load]);

  const expenses = data?.expenses ?? [];
  const summary = data?.summary;
  const categories = data?.categories ?? [...EXPENSE_CATEGORIES];

  const downloadReport = () => {
    const rows = expenses.map((e) => [
      new Date(e.at).toLocaleDateString("en-GB"),
      e.category,
      e.title,
      `Rs. ${e.amount.toLocaleString("en-IN")}`,
      e.recurring ? "Recurring" : "One-off",
    ]);
    const byCat = summary
      ? summary.byCategory.map((c) => [c.category, String(c.count), `Rs. ${c.total.toLocaleString("en-IN")}`])
      : [];
    const monthTotal = summary?.monthTotal ?? expenses.reduce((a, e) => a + e.amount, 0);
    const count = summary?.count ?? expenses.length;
    const blob = buildReportPdf({
      title: "Branch expense report",
      subtitle: "Expense ledger with category breakdown",
      meta: [
        ["Branch", rid],
        ["Period", "This month"],
        ["Entries", String(count)],
        ["Month total", `Rs. ${monthTotal.toLocaleString("en-IN")}`],
        ["Generated", new Date().toLocaleDateString("en-GB")],
      ],
      sections: [
        {
          title: "Expense ledger",
          columns: [
            { label: "Date", w: 1.3 },
            { label: "Category", w: 1.6 },
            { label: "Description", w: 3 },
            { label: "Amount", w: 1.2 },
            { label: "Type", w: 1 },
          ],
          rows,
          totals: ["Total", "", "", `Rs. ${monthTotal.toLocaleString("en-IN")}`, ""],
        },
        {
          title: "Spend by category",
          columns: [
            { label: "Category", w: 2.5 },
            { label: "Entries", w: 1 },
            { label: "Total", w: 1.5 },
          ],
          rows: byCat,
          totals: ["Grand total", String(count), `Rs. ${monthTotal.toLocaleString("en-IN")}`],
        },
      ],
      foot: "Generated from Foodailo Restaurant OS",
    });
    downloadPdf(blob, `Expense_Report_${rid}_${new Date().toISOString().slice(0, 10)}.pdf`);
    push("Expense report PDF downloaded.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Branch expenses</h2>
          <p className="mt-0.5 text-xs text-ink-400">Rent, salary, gas and supplies — tracked per branch location, categories are configurable.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={downloadReport} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 py-2 text-sm font-bold text-ink-700 hover:bg-ink-50">
            <FileDown className="h-4 w-4" /> Download PDF
          </button>
          <button onClick={() => setManage(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 px-3.5 py-2 text-sm font-bold text-ink-700 hover:bg-ink-50">
            <Settings2 className="h-4 w-4" /> Categories
          </button>
          <button onClick={() => setAdd(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
            <Plus className="h-4 w-4" /> Add expense
          </button>
        </div>
      </div>

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="This month" value={formatNepaliRupees(summary?.monthTotal ?? 0, { compact: true })} hint={`${summary?.count ?? 0} expense entries`} icon={<Receipt className="h-4 w-4" />} />
            <Stat label="Avg daily spend" value={formatNepaliRupees(summary?.avgDaily ?? 0)} hint="rolling 30 days" icon={<TrendingDown className="h-4 w-4" />} />
            <Stat label="Largest category" value={summary?.largestCategory?.category ?? "—"} hint={summary?.largestCategory ? `${formatNepaliRupees(summary.largestCategory.total, { compact: true })} · ${summary.largestCategory.pct}% of spend` : "no data"} icon={<PiggyBank className="h-4 w-4" />} />
            <Stat label="Recurring commitments" value={formatNepaliRupees(summary?.recurring ?? 0, { compact: true })} hint="rent & payroll" icon={<Repeat className="h-4 w-4" />} />
          </div>

          {summary && summary.byCategory.length > 0 && (
            <Card className="p-4">
              <p className="mb-3 font-semibold text-ink-900">Spend by category</p>
              <div className="space-y-2.5">
                {summary.byCategory.map((c) => {
                  const pct = summary.monthTotal ? Math.round((c.total / summary.monthTotal) * 100) : 0;
                  return (
                    <div key={c.category}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-semibold text-ink-700">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorFor(c.category) }} />
                          {c.category}
                          <span className="text-ink-400">· {c.count}</span>
                        </span>
                        <span className="font-semibold text-ink-900">{formatNepaliRupees(c.total)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: colorFor(c.category) }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          <Card>
            <CardContent className="p-0">
              {expenses.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={<Receipt className="h-5 w-5" />} title="No expenses recorded" description="Add your first expense to start tracking branch costs." />
                </div>
              ) : (
                <div className="divide-y divide-ink-100">
                  {expenses.map((e) => (
                    <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink-50 text-ink-500" style={{ color: colorFor(e.category) }}>
                        <Receipt className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{e.title}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-400">
                          <Badge tone={toneFor(e.category)}>{e.category}</Badge>
                          {e.recurring && <Badge tone="neutral" outline>Recurring</Badge>}
                          <span>{timeAgo(e.at)}</span>
                        </div>
                      </div>
                      <span className="shrink-0 font-semibold text-ink-900">{formatNepaliRupees(e.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <AddExpenseModal open={add} onClose={() => setAdd(false)} rid={rid} categories={categories} onSaved={() => { setAdd(false); load(); }} push={push} />
      <ManageCategoriesModal open={manage} onClose={() => setManage(false)} rid={rid} categories={categories} onSaved={() => { setManage(false); load(); }} push={push} />
    </div>
  );
}

function AddExpenseModal({ open, onClose, rid, categories, onSaved, push }: { open: boolean; onClose: () => void; rid: string; categories: string[]; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [title, setTitle] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [category, setCategory] = React.useState<string>(categories[0] ?? EXPENSE_CATEGORIES[0]);
  const [recurring, setRecurring] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const save = () => {
    if (!title.trim()) return push("Expense title is required.", "error");
    const amt = Number(amount);
    if (!amt || amt <= 0) return push("Enter a valid amount.", "error");
    setSaving(true);
    apiFetch("restaurant/expenses", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, title: title.trim(), amount: amt, category, recurring }),
    })
      .then(() => { push("Expense added."); setTitle(""); setAmount(""); setRecurring(false); onSaved(); })
      .catch(() => push("Could not save expense.", "error"))
      .finally(() => setSaving(false));
  };

  return (
    <Modal open={open} onClose={onClose} title="Record expense" size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={save} disabled={saving} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            {saving ? "Saving…" : "Add expense"}
          </button>
        </div>
      }>
      <div className="grid gap-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. LPG refill" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Amount (Rs.)</label>
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="recurring" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} className="h-4 w-4 rounded border-ink-300" />
          <label htmlFor="recurring" className="flex items-center gap-1.5 text-sm font-semibold text-ink-700">
            <Repeat className="h-3.5 w-3.5 text-ink-400" /> Recurring (rent, payroll, standing costs)
          </label>
        </div>
      </div>
    </Modal>
  );
}

function ManageCategoriesModal({ open, onClose, rid, categories, onSaved, push }: { open: boolean; onClose: () => void; rid: string; categories: string[]; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [draft, setDraft] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const builtins = EXPENSE_CATEGORIES as readonly string[];
  const customs = categories.filter((c) => !builtins.includes(c));

  const addCustom = () => {
    const name = draft.trim();
    if (!name) return push("Enter a category name.", "error");
    if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) return push("That category already exists.", "error");
    setDraft("");
    setCategories([...customs, name]);
  };

  const setCategories = (next: string[]) => {
    setSaving(true);
    apiFetch("restaurant/expenses/categories", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, categories: [...builtins, ...next] }),
    })
      .then(() => { push("Categories updated."); onSaved(); })
      .catch(() => push("Could not update categories.", "error"))
      .finally(() => setSaving(false));
  };

  const removeCustom = (name: string) => setCategories(customs.filter((c) => c !== name));

  return (
    <Modal open={open} onClose={onClose} title="Expense categories" size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Done</button>
        </div>
      }>
      <div className="space-y-4">
        <p className="text-xs text-ink-400">Preset categories cover the standard food business costs. Add your own to fit how your branch operates.</p>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Preset</p>
          <div className="flex flex-wrap gap-1.5">
            {builtins.map((c) => (
              <span key={c} className="inline-flex items-center gap-1 rounded-lg bg-ink-50 px-2.5 py-1.5 text-xs font-semibold text-ink-600">
                <Lock className="h-3 w-3 text-ink-400" /> {c}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-400">Custom</p>
          {customs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-ink-200 p-3 text-center text-xs text-ink-400">No custom categories yet — add one below.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {customs.map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700">
                  {c}
                  <button onClick={() => !saving && removeCustom(c)} className="rounded p-0.5 hover:bg-brand-100" aria-label={`Remove ${c}`}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addCustom(); }} placeholder="e.g. Staff meals" className="h-10 flex-1 rounded-xl border border-ink-200 px-3 text-sm" />
          <button onClick={addCustom} disabled={saving} className="inline-flex items-center gap-1 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800 disabled:opacity-50">
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </div>
    </Modal>
  );
}

function Stat({ label, value, hint, icon }: { label: string; value: string; hint: string; icon: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
      </div>
      <p className="mt-1 truncate font-display text-lg font-bold text-ink-900" title={value}>{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}