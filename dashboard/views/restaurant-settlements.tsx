"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton, Progress } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { cn, formatNepaliRupees } from "@/lib/utils";
import { Landmark, Wallet, CalendarClock, Download, ArrowDownToLine, Receipt } from "lucide-react";

interface SettlementsData {
  settlements: any[];
  summary: { netPaid: number; openValue: number; nextDueOn: string | null; gmv: number; commissions: number };
}

const STATUS_TONE: Record<string, "success" | "warning" | "info"> = {
  PAID: "success",
  PROCESSING: "warning",
  SCHEDULED: "info",
};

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
    return () => {
      alive = false;
    };
  }, [path, key]);
  return { data, loading };
}

export function SettlementsSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [tick, setTick] = React.useState(0);
  const { data, loading } = useFetch<SettlementsData>(`restaurant/settlements?restaurantId=${rid}&t=${tick}`, `set-${rid}-${tick}`);
  const [sel, setSel] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const list = data?.settlements ?? [];
  const selected = list.find((s) => s.id === sel) ?? list[0];
  const s = data?.summary;

  const advance = async (settlementId: string) => {
    setBusy(true);
    try {
      await apiFetch("restaurant/settlements/advance", { method: "POST", body: JSON.stringify({ settlementId }) });
      push("Settlement moved to processing — released on the payout run.");
      setTick((t) => t + 1);
    } catch (e) {
      push(e instanceof Error ? e.message.replace(/^Error:\s*/, "") : "Advance failed.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SectionHeader title="Foodailo settlements" sub="Weekly statements — what customers paid, what Foodailo keeps, what reaches your bank" />
      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Net paid" value={formatNepaliRupees(s?.netPaid ?? 0, { compact: true })} hint="settled to date" icon={<ArrowDownToLine className="h-4 w-4" />} accent />
            <StatCard label="Open value" value={formatNepaliRupees(s?.openValue ?? 0, { compact: true })} hint="processing + scheduled" icon={<Wallet className="h-4 w-4" />} />
            <StatCard label="Next payout" value={s?.nextDueOn ? new Date(s.nextDueOn).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"} hint="to ***{bankLast4}" icon={<CalendarClock className="h-4 w-4" />} />
            <StatCard label="GMV settled" value={formatNepaliRupees(s?.gmv ?? 0, { compact: true })} hint={`${formatNepaliRupees(s?.commissions ?? 0, { compact: true })} commission`} icon={<Receipt className="h-4 w-4" />} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <div>
                  <CardTitle>Settlement cycles</CardTitle>
                  <CardDescription>One per week · Monday cycle · auto-reconciled</CardDescription>
                </div>
                <Badge tone="brand">Weekly</Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-ink-100">
                  {list.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setSel(st.id)}
                      className={cn(
                        "grid w-full grid-cols-2 items-center gap-2 px-5 py-3 text-left transition-colors hover:bg-brand-50/40 sm:grid-cols-[1.4fr_0.6fr_1fr_1fr_1fr_0.8fr]",
                        selected?.id === st.id && "bg-brand-50/70",
                      )}
                    >
                      <span className="text-sm font-semibold text-ink-900">
                        {new Date(st.periodStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}–{new Date(st.periodEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </span>
                      <span className="text-xs text-ink-500">{st.orderCount} orders</span>
                      <span className="text-right text-sm text-ink-700">{formatNepaliRupees(st.gmv, { compact: true })}</span>
                      <span className="hidden text-right text-xs text-ink-400 sm:block">−{formatNepaliRupees(st.commission, { compact: true })}</span>
                      <span className="hidden text-left font-semibold text-ink-900 sm:block">{formatNepaliRupees(st.netPayout, { compact: true })}</span>
                      <span className="flex justify-end"><Badge tone={STATUS_TONE[st.status] ?? "neutral"}>{st.status.replace(/_/g, " ")}</Badge></span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Statement detail</CardTitle>
                <CardDescription>{selected?.number ?? "—"}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {!selected ? (
                  <p className="py-8 text-center text-xs text-ink-400">No settlements yet.</p>
                ) : (
                  <>
                    <p className="flex items-center gap-2 text-xs text-ink-500">
                      <Landmark className="h-4 w-4 text-brand-500" /> {selected.payoutMethod} · ****{selected.bankLast4}
                    </p>
                    <div className="space-y-2 rounded-xl bg-ink-50/70 p-4">
                      <Line label="GMV (customer paid)" value={formatNepaliRupees(selected.gmv)} />
                      <Line label={`Commission (${selected.commissionPct}%)`} value={`− ${formatNepaliRupees(selected.commission)}`} muted />
                      <Line label="Delivery fee share" value={`+ ${formatNepaliRupees(selected.deliveryFeeShare)}`} />
                      <Line label="Adjustments (vouchers)" value={`− ${formatNepaliRupees(selected.adjustments)}`} muted />
                      <Line label="Deductions (COD, com." value={`− ${formatNepaliRupees(selected.deductions)}`} muted />
                      <div className="border-t border-ink-200 pt-2 font-semibold text-ink-900"><span>Net payout</span><span>{formatNepaliRupees(selected.netPayout)}</span></div>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-500">Status</span>
                      <Badge tone={STATUS_TONE[selected.status] ?? "neutral"}>{selected.status}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-500">{selected.status === "PAID" ? "Paid on" : "Due by"}</span>
                      <span className="font-medium text-ink-800">{new Date(selected.paidAt ?? selected.dueOn).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                    </div>
                    <Progress value={selected.status === "PAID" ? 100 : selected.status === "PROCESSING" ? 66 : 33} barClassName={selected.status === "PAID" ? "bg-success" : undefined} />
                    {selected.status === "SCHEDULED" && (
                      <div className="flex flex-col gap-3">
                        <Button size="sm" className="w-full" variant="outline" disabled={busy} onClick={() => advance(selected.id)}>
                          <Wallet className="h-4 w-4" /> Advance to processing
                        </Button>
                        <p className="text-xs text-ink-400">Moves this statement into the processing queue for the next payout run.</p>
                      </div>
                    )}
                    <Button
                      size="sm"
                      className="w-full"
                      variant="outline"
                      onClick={() => push(`Statement ${selected.number} will be emailed as PDF (demo).`)}
                    >
                      <Download className="h-4 w-4" /> Download statement
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function StatCard({ label, value, hint, icon, accent }: { label: string; value: string; hint: string; icon: React.ReactNode; accent?: boolean }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", accent ? "bg-brand-50 text-brand-600" : "bg-ink-50 text-ink-500")}>{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}

function Line({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-500">{label}</span>
      <span className={cn("font-medium", muted ? "text-ink-600" : "text-ink-900")}>{value}</span>
    </div>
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