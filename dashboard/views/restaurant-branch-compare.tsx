"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { formatNepaliRupees } from "@/lib/utils";
import { GitCompareArrows, Building2, Trophy, Star, TrendingUp, Wallet, Boxes, Users, Utensils } from "lucide-react";

interface BranchRow {
  id: string;
  name: string;
  slug: string;
  area: string;
  city: string;
  rating: number;
  reviewCount: number;
  tier: string;
  status: string;
  orders30: number;
  revenue30: number;
  avgOrderValue: number;
  revenue7d: number;
  todayOrders: number;
  menuItems: number;
  staff: number;
  expensesMonth: number;
  expenseRatio: number;
  topItem: { name: string; emoji: string; sold: number; popularity: number } | null;
}

interface CompareData {
  group: { id: string; name: string };
  branches: BranchRow[];
  totals: { orders30: number; revenue30: number; expensesMonth: number; avgRating: number; menuItems: number; staff: number };
  insights: {
    type: string;
    label: string;
    branchId: string | null;
    detail: string | null;
    value?: number;
  }[];
}

const TIER_BADGE: Record<string, "neutral" | "brand" | "success"> = { STARTUP: "neutral", GROWTH: "brand", SCALE: "success" };

export function BranchCompareSection({ rid }: { rid: string }) {
  const [data, setData] = React.useState<CompareData | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let alive = true;
    apiFetch<CompareData>(`restaurant/group/compare?restaurantId=${rid}`)
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e) => alive && setError(e?.message ?? "Could not load branches."));
    return () => { alive = false; };
  }, [rid]);

  if (error) {
    return (
      <div className="space-y-4">
        <Header groupName={null} />
        <Card className="p-6">
          <EmptyState
            icon={<GitCompareArrows className="h-5 w-5" />}
            title="No restaurant group"
            description={error}
          />
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Header groupName={null} />
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const ranked = [...data.branches].sort((a, b) => b.revenue30 - a.revenue30);
  const maxRevenue = ranked[0]?.revenue30 || 1;
  const maxExpenses = Math.max(...ranked.map((b) => b.expensesMonth), 1);
  const branchName = (id: string | null) => data.branches.find((b) => b.id === id)?.name ?? null;
  const bestStars = Math.max(...data.branches.map((b) => b.rating), 0);

  return (
    <div className="space-y-4">
      <Header groupName={data.group.name} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Network revenue (30d)" value={formatNepaliRupees(data.totals.revenue30, { compact: true })} hint={`${data.branches.length} branches`} icon={<Wallet className="h-4 w-4" />} />
        <Stat label="Orders (30d)" value={String(data.totals.orders30)} hint="across the group" icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label="Expenses (30d)" value={formatNepaliRupees(data.totals.expensesMonth, { compact: true })} hint="all branch locations" icon={<Boxes className="h-4 w-4" />} />
        <Stat label="Avg rating" value={data.totals.avgRating.toFixed(2)} hint={`${data.totals.menuItems} menu items · ${data.totals.staff} staff`} icon={<Star className="h-4 w-4" />} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.insights.map((ins) => (
          <Card key={ins.type} className="p-4">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
              <Trophy className="h-3.5 w-3.5 text-amber-500" /> {ins.label}
            </div>
            <p className="mt-1.5 truncate font-semibold text-ink-900">{branchName(ins.branchId) ?? "—"}</p>
            <p className="mt-0.5 truncate text-xs text-ink-400">{ins.detail}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <p className="mb-4 font-semibold text-ink-900">Revenue vs expenses — this month</p>
          <div className="space-y-4">
            {ranked.map((b) => (
              <div key={b.id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-ink-700">
                    <span className="flex h-5 w-5 items-center justify-center rounded-lg bg-brand-50 text-[10px] text-brand-700">{ranked.indexOf(b) + 1}</span>
                    <Building2 className="h-3.5 w-3.5 text-ink-400" /> {b.name}
                    <span className="text-ink-400">· {b.area}</span>
                  </span>
                  <span className="font-semibold text-ink-900">{formatNepaliRupees(b.revenue30)}</span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.round((b.revenue30 / maxRevenue) * 100)}%` }} />
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink-100">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.round((b.expensesMonth / maxExpenses) * 100)}%` }} />
                  </div>
                </div>
                <p className="mt-0.5 text-[10px] text-ink-400">Expenses: {formatNepaliRupees(b.expensesMonth)} · {b.expenseRatio}% of revenue</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-[11px] uppercase tracking-wide text-ink-400">
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3 text-right">Today</th>
                  <th className="px-4 py-3 text-right">Orders 30d</th>
                  <th className="px-4 py-3 text-right">Revenue 30d</th>
                  <th className="px-4 py-3 text-right">Avg order</th>
                  <th className="px-4 py-3 text-right">Expenses</th>
                  <th className="px-4 py-3">Top item</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-50">
                {ranked.map((b, i) => (
                  <tr key={b.id} className="hover:bg-ink-50/50">
                    <td className="px-4 py-3">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-ink-100 text-ink-700" : i === 2 ? "bg-orange-100 text-orange-700" : "bg-ink-50 text-ink-400"}`}>{i + 1}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Building2 className="h-4 w-4" /></span>
                        <div>
                          <p className="font-semibold text-ink-900">{b.name}</p>
                          <p className="text-[11px] text-ink-400">{b.area}, {b.city} · {b.menuItems} items · {b.staff} staff</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`font-semibold ${b.rating >= bestStars && b.rating > 4.6 ? "text-amber-600" : "text-ink-900"}`}>{b.rating.toFixed(1)}</span>
                        <Star className={`h-3.5 w-3.5 ${b.rating >= bestStars && b.rating > 4.6 ? "text-amber-400" : "text-ink-300"}`} />
                        <Badge tone={TIER_BADGE[b.tier] ?? "neutral"}>{b.tier.toLowerCase()}</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right"><span className="font-semibold text-ink-700">{b.todayOrders}</span></td>
                    <td className="px-4 py-3 text-right font-semibold text-ink-900">{b.orders30}</td>
                    <td className="px-4 py-3 text-right font-semibold text-brand-700">{formatNepaliRupees(b.revenue30)}</td>
                    <td className="px-4 py-3 text-right text-ink-600">{formatNepaliRupees(b.avgOrderValue)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-semibold text-ink-700">{formatNepaliRupees(b.expensesMonth)}</span>
                      <span className="ml-1.5 text-[11px] text-ink-400">({b.expenseRatio}%)</span>
                    </td>
                    <td className="px-4 py-3">
                      {b.topItem ? (
                        <span className="flex items-center gap-1.5 text-ink-700">
                          <span>{b.topItem.emoji}</span>
                          <span className="truncate max-w-[160px]">{b.topItem.name}</span>
                          <Utensils className="h-3 w-3 text-ink-300" />
                          <span className="text-[11px] text-ink-400">{b.topItem.popularity}%</span>
                        </span>
                      ) : <span className="text-ink-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Header({ groupName }: { groupName: string | null }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-xl font-bold text-ink-900">Branch comparison</h2>
          {groupName && <Badge tone="brand">{groupName}</Badge>}
        </div>
        <p className="mt-0.5 text-xs text-ink-400">Same brand, every location — rank revenue, orders, expenses and efficiency side by side.</p>
      </div>
      <div className="flex items-center gap-4 text-[11px] text-ink-400">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Revenue</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Expenses</span>
      </div>
    </div>
  );
}

function Stat({ label, value, hint, icon }: { label: string; value: string; hint: string; icon: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}