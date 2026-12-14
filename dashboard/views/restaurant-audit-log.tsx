"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { timeAgo, formatNepaliRupees } from "@/lib/utils";
import { Landmark, Trash2, Star, Receipt, UserCog } from "lucide-react";

interface AuditData {
  orders: any[];
  settlements: any[];
  wastage: { recent: any[] };
  reviews: any[];
  staff: any[];
}

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    apiFetch<T>(path)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [path, key]);
  return { data, loading };
}

export function AuditLogSection({ rid }: { rid: string }) {
  const { data: orders } = useFetch<{ orders: any[] }>(`restaurant/orders?restaurantId=${rid}`, `au-o-${rid}`);
  const { data: settlements } = useFetch<{ settlements: any[] }>(`restaurant/settlements?restaurantId=${rid}`, `au-s-${rid}`);
  const { data: wastage } = useFetch<{ recent: any[] }>(`restaurant/wastage?restaurantId=${rid}`, `au-w-${rid}`);
  const { data: reviews } = useFetch<{ reviews: any[] }>(`restaurant/reviews?restaurantId=${rid}`, `au-r-${rid}`);
  const { data: staff } = useFetch<{ staff: any[] }>(`restaurant/staff?restaurantId=${rid}`, `au-st-${rid}`);

  const events: { at: string; icon: React.ReactNode; tone: string; title: string; detail: string }[] = [];

  for (const o of (orders?.orders ?? []).slice(0, 60)) {
    events.push({ at: o.placedAt, icon: <Receipt className="h-3.5 w-3.5" />, tone: "bg-brand-50 text-brand-700", title: `Order ${o.id} ${o.status.replace(/_/g, " ").toLowerCase()}`, detail: `${o.customerName} · ${formatNepaliRupees(o.total)} · ${timeAgo(o.placedAt)}` });
  }
  for (const s of (settlements?.settlements ?? [])) {
    events.push({ at: s.periodEnd, icon: <Landmark className="h-3.5 w-3.5" />, tone: "bg-green-50 text-green-700", title: `Settlement ${s.number} → ${s.status}`, detail: `${formatNepaliRupees(s.netPayout)} net · period ${new Date(s.periodStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}–${new Date(s.periodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` });
  }
  for (const w of (wastage?.recent ?? []).slice(0, 30)) {
    events.push({ at: w.at, icon: <Trash2 className="h-3.5 w-3.5" />, tone: "bg-red-50 text-danger", title: `Wastage −${w.qty}${w.unit ?? ""} ${w.ingredientName}`, detail: `${w.note ?? "Logged waste"} · ${formatNepaliRupees(w.cost ?? 0)} · ${timeAgo(w.at)}` });
  }
  for (const r of (reviews?.reviews ?? []).slice(0, 30)) {
    events.push({ at: r.at, icon: <Star className="h-3.5 w-3.5" />, tone: "bg-amber-50 text-amber-700", title: `Review from ${r.customerName} (${r.status})`, detail: `${r.comment ?? ""} · ${timeAgo(r.at)}` });
  }
  for (const st of (staff?.staff ?? [])) {
    events.push({ at: st.joinedAt, icon: <UserCog className="h-3.5 w-3.5" />, tone: "bg-sky-50 text-sky-700", title: `${st.name} joined as ${st.position ?? st.role ?? "staff"}`, detail: `${st.shift ?? ""} shift · ${timeAgo(st.joinedAt)}` });
  }

  const sorted = events.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 80);
  const loading = !orders && !settlements && !wastage && !reviews && !staff;

  return (
    <>
      <SectionHeader title="Audit log" sub="Full event trail across orders, waste, reviews, staff and settlements" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>{events.length} events reconstructed from live data</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative space-y-0 before:absolute before:left-[19px] before:top-1 before:h-full before:w-px before:bg-ink-100">
              {sorted.map((e, i) => (
                <div key={i} className="relative flex items-start gap-3 pb-3">
                  <span className={`z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink-100 ${e.tone}`}>{e.icon}</span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm font-semibold text-ink-900">{e.title}</p>
                    <p className="text-xs text-ink-400 line-clamp-1">{e.detail}</p>
                  </div>
                  <span className="ml-auto pt-1 text-[10px] text-ink-300">{timeAgo(e.at)}</span>
                </div>
              ))}
            </div>
            {sorted.length === 0 && <p className="py-10 text-center text-sm text-ink-400">No activity yet for this demo branch.</p>}
          </CardContent>
        </Card>
      )}
    </>
  );
}

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-xl font-bold text-ink-900">{title}</h2>
      <p className="mt-0.5 text-xs text-ink-400">{sub}</p>
    </div>
  );
}