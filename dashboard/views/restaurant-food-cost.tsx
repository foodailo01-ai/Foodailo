"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { TrendingUp, TrendingDown, AlertTriangle, Calculator, PackageCheck, Receipt, ArrowUpRight, ArrowDownRight, Scale } from "lucide-react";
import { cn, formatNepaliRupees } from "@/lib/utils";
import { foodCostStatus, foodCostHeadroom, marginPctFromFoodCost, priceForFoodCostTarget, type FoodCostStatus } from "@/lib/pricing";

interface IngredientLine {
  id: string;
  name: string;
  unit: string;
  qty: number;
  unitCost: number;
  lineCost: number;
}

const FOOD_COST_TARGET_CHOICES = [30, 33, 35, 38, 40, 42, 45];

/**
 * Kitchen-wide food-cost target. Single control reused by the Food Cost page,
 * the Recipes page and the recipe editor so the target can never disagree
 * between screens.
 */
export function FoodCostTargetControl({ rid, value, onChange, compact }: {
  rid: string;
  value: number;
  onChange: (t: number) => void;
  compact?: boolean;
}) {
  const { push } = useToast();
  const [saving, setSaving] = React.useState(false);

  const save = () => {
    setSaving(true);
    apiFetch("restaurant/foodcost/target", { method: "POST", body: JSON.stringify({ restaurantId: rid, target: value }) })
      .then(() => push(`Target food cost set to ${value}%.`))
      .catch(() => push("Could not save target.", "error"))
      .finally(() => setSaving(false));
  };

  return (
    <div className={cn("flex flex-col gap-1.5", compact && "rounded-xl bg-ink-50/80 px-2.5 py-2")}>
      <label className="flex items-center gap-2 text-xs font-semibold text-ink-500">
        <Scale className="h-4 w-4 shrink-0" /> Target food cost
        <select
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-9 rounded-xl border border-ink-200 bg-white px-2 text-sm font-semibold text-ink-800"
        >
          {FOOD_COST_TARGET_CHOICES.map((t) => (
            <option key={t} value={t}>{t}%</option>
          ))}
        </select>
        <button
          onClick={save}
          disabled={saving}
          className="rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white hover:bg-ink-800 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </label>
    </div>
  );
}

interface CostItem {
  itemId: string;
  name: string;
  emoji: string;
  price: number;
  mrp: number;
  unitCost: number;
  packagingCost: number;
  totalCost: number;
  foodCostPct: number;
  margin: number;
  discountPct: number;
  effectivePrice: number;
  marginAtEffective: number;
  foodCostAtEffective: number;
  target: number;
  status: "HEALTHY" | "ATTENTION" | "CRITICAL";
  ingredients: IngredientLine[];
}

interface HistoryRow {
  ingredientId: string;
  name: string;
  unit: string;
  currentPrice: number;
  changePct: number;
  spark: number[];
}

interface CostAlert {
  ingredientId: string;
  name: string;
  changePct: number;
  affected: { itemId: string; name: string; price: number; foodCostPct: number; totalCost: number }[];
}

interface FoodCostData {
  items: CostItem[];
  history: HistoryRow[];
  alerts: CostAlert[];
  kpis: { avgFoodCostPct: number; avgMargin: number; ingredientSpend: number; wastageCost: number; healthyCount: number; attentionCount: number; criticalCount: number };
  targetDefault: number;
}

export function FoodCostSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<FoodCostData | null>(null);
  const [target, setTarget] = React.useState(38);
  const [openItem, setOpenItem] = React.useState<CostItem | null>(null);
  const [dismissed, setDismissed] = React.useState<string[]>([]);

  React.useEffect(() => {
    let alive = true;
    apiFetch<FoodCostData>(`restaurant/foodcost?restaurantId=${rid}`)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setTarget(d.targetDefault);
      })
      .finally(() => alive && undefined);
    return () => {
      alive = false;
    };
  }, [rid]);

  const items = data?.items ?? [];
  const alerts = (data?.alerts ?? []).filter((a) => !dismissed.includes(a.ingredientId));

  const statusOf = (item: CostItem) => foodCostStatus(item.foodCostPct, target);

  const kpis = data?.kpis;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Food cost engine</h2>
          <p className="mt-0.5 text-xs text-ink-400">
            Recipes, unit costs and margin per dish — computed from live ingredient prices on the mock backend.
          </p>
        </div>
        <FoodCostTargetControl rid={rid} value={target} onChange={setTarget} />
      </div>

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <>
          <KpiRow kpis={kpis!} />

          {alerts.length > 0 && (
            <div className="grid gap-3 lg:grid-cols-2">
              {alerts.map((a) => (
                <div key={a.ingredientId} className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700"><AlertTriangle className="h-4 w-4" /></span>
                      <div>
                        <p className="text-sm font-bold text-ink-900">Cost alert — {a.name}</p>
                        <p className="text-xs text-amber-800">Price increased {a.changePct.toFixed(1)}% over 3 weeks.</p>
                      </div>
                    </div>
                    <Badge tone="warning">+{a.changePct.toFixed(1)}%</Badge>
                  </div>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-ink-400">Affected products</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {a.affected.map((af) => (
                      <button
                        key={af.itemId}
                        onClick={() => setOpenItem(items.find((i) => i.itemId === af.itemId) ?? null)}
                        className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-ink-700 hover:border-brand-400"
                      >
                        {af.name} · {af.foodCostPct.toFixed(1)}% cost
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setOpenItem(items.find((i) => a.affected.some((af) => af.itemId === i.itemId)) ?? null)}
                      className="rounded-lg bg-ink-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-ink-800"
                    >
                      Review pricing
                    </button>
                    <button onClick={() => setDismissed((d) => [...d, a.ingredientId])} className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50">
                      Dismiss
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-amber-700">Foodailo never changes your customer prices automatically.</p>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Dish cost & margin</CardTitle>
                <CardDescription>Tap any dish to see its recipe cost breakdown</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {items.map((item) => {
                  const st = statusOf(item);
                  return (
                    <button
                      key={item.itemId}
                      onClick={() => setOpenItem(item)}
                      className="flex w-full items-center gap-3 rounded-xl border border-ink-100 bg-white p-3 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                    >
                      <span className="text-xl">{item.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{item.name}</p>
                        <div className="mt-1 flex items-center gap-1.5">
                          <p className="text-xs text-ink-500">{formatNepaliRupees(item.price)}</p>
                          <span className="text-ink-300">·</span>
                          <p className="text-xs text-ink-400">cost {formatNepaliRupees(item.totalCost)}</p>
                          <span className="text-ink-300">·</span>
                          <p className={cn("text-xs font-bold", item.margin >= 0 ? "text-success" : "text-danger")}>
                            {formatNepaliRupees(item.margin)} margin
                          </p>
                          {item.discountPct > 0 && (
                            <>
                              <span className="text-ink-300">·</span>
                              <p className="text-xs font-bold text-amber-600">
                                {formatNepaliRupees(item.marginAtEffective)} at {item.discountPct}% off
                              </p>
                            </>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 w-full max-w-[140px] overflow-hidden rounded-full bg-ink-100">
                            <div
                              className={cn("h-full rounded-full", st === "HEALTHY" ? "bg-green-500" : st === "ATTENTION" ? "bg-amber-500" : "bg-red-500")}
                              style={{ width: `${Math.min(item.foodCostPct, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-ink-700">{item.foodCostPct.toFixed(1)}%</span>
                        </div>
                      </div>
                      <FoodCostStatusChip st={st} headroom={foodCostHeadroom(item.foodCostPct, target)} />
                    </button>
                  );
                })}
                {items.length === 0 && <p className="py-10 text-center text-sm text-ink-400">No menu items with recipes yet.</p>}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Ingredient price history</CardTitle>
                  <CardDescription>3-week trend vs current purchase price</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {(data?.history ?? []).slice(0, 8).map((h) => (
                    <div key={h.ingredientId} className="flex items-center gap-3 rounded-xl border border-ink-100 p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{h.name}</p>
                        <p className="text-xs text-ink-400">{formatNepaliRupees(h.currentPrice)}/{h.unit}</p>
                      </div>
                      <Sparkline values={h.spark} up={h.changePct >= 0} />
                      <span className={cn("flex items-center gap-1 text-xs font-bold", h.changePct >= 0 ? "text-danger" : "text-success")}>
                        {h.changePct >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                        {h.changePct >= 0 ? "+" : ""}{h.changePct.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                  {(data?.history ?? []).length === 0 && <p className="py-8 text-center text-sm text-ink-400">No ingredient series.</p>}
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-1.5 p-4 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Why this matters</p>
                  <p className="text-ink-600">
                    Food Cost % = total recipe cost ÷ selling price. When an ingredient goes up, your margin shrinks before you notice it.
                    Foodailo flags it on every affected dish — review pricing, portion, or supplier before it eats into profit.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}

      <RecipeModal
        item={openItem}
        target={target}
        onClose={() => setOpenItem(null)}
        onShowFull={push}
      />
    </div>
  );
}

function KpiRow({ kpis }: { kpis: NonNullable<FoodCostData["kpis"]> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Avg food cost" value={`${kpis.avgFoodCostPct.toFixed(1)}%`} hint={`${kpis.healthyCount} healthy · ${kpis.criticalCount} critical`} icon={<Calculator className="h-4 w-4" />} tone={kpis.avgFoodCostPct > 40 ? "danger" : "ok"} />
      <StatCard label="Avg gross margin" value={formatNepaliRupees(kpis.avgMargin)} hint="per dish" icon={<Receipt className="h-4 w-4" />} tone="ok" />
      <StatCard label="14-day ingredient spend" value={formatNepaliRupees(kpis.ingredientSpend, { compact: true })} hint="purchase orders" icon={<PackageCheck className="h-4 w-4" />} tone="neutral" />
      <StatCard label="Wastage cost" value={formatNepaliRupees(kpis.wastageCost, { compact: true })} hint="logged waste, 14 days" icon={<TrendingDown className="h-4 w-4" />} tone={kpis.wastageCost > 5000 ? "danger" : "neutral"} />
    </div>
  );
}

function StatCard({ label, value, hint, icon, tone }: { label: string; value: string; hint: string; icon: React.ReactNode; tone: "ok" | "danger" | "neutral" }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", tone === "danger" ? "bg-red-50 text-danger" : "bg-brand-50 text-brand-600")}>{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}

export function FoodCostStatusChip({ st, headroom }: { st: FoodCostStatus; headroom?: number }) {
  const tone = st === "HEALTHY" ? "success" : st === "ATTENTION" ? "warning" : "danger";
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge tone={tone}>{st.toLowerCase()}</Badge>
      {typeof headroom === "number" && (
        <span className={cn("text-[11px] font-semibold", headroom < 0 ? "text-danger" : "text-ink-400")}>
          {headroom < 0 ? `${Math.abs(headroom)} pts over` : `${headroom} pts headroom`}
        </span>
      )}
    </span>
  );
}

function Sparkline({ values, up }: { values: number[]; up: boolean }) {
  if (!values.length) return <span className="h-8 w-20 rounded-md bg-ink-100" />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const w = 80;
  const h = 28;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / range) * h - 2}`).join(" ");
  return (
    <svg width={w} height={h} className="shrink-0 overflow-visible">
      <polyline points={pts} fill="none" stroke={up ? "#DC2626" : "#16A34A"} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function RecipeModal({ item, target, onClose, onShowFull }: { item: CostItem | null; target: number; onClose: () => void; onShowFull: (msg: string, tone?: "error") => void }) {
  if (!item) return null;
  const unitCost = item.ingredients.reduce((a, i) => a + i.lineCost, 0);
  const st = foodCostStatus(item.foodCostPct, target);
  return (
    <Modal open={!!item} onClose={onClose} title={`${item.emoji} ${item.name}`} size="md">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <MiniStat label="Selling price" value={formatNepaliRupees(item.price)} />
          <MiniStat label="Unit cost" value={formatNepaliRupees(item.totalCost)} />
          <MiniStat label="Gross margin" value={`${formatNepaliRupees(item.margin)} · ${marginPctFromFoodCost(item.foodCostPct)}%`} tone={item.margin >= 0 ? "ok" : "bad"} />
          <MiniStat label="Food cost" value={`${item.foodCostPct.toFixed(1)}%`} tone={st === "CRITICAL" ? "bad" : st === "ATTENTION" ? "warn" : "ok"} />
        </div>

        {item.foodCostPct > target && (
          <p className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-900">
            Over the {target}% target. Hitting it means selling at {formatNepaliRupees(priceForFoodCostTarget(item.totalCost, target))}
            {priceForFoodCostTarget(item.totalCost, target) > item.price
              ? ` (${formatNepaliRupees(priceForFoodCostTarget(item.totalCost, target) - item.price)} more than today) or trimming ${formatNepaliRupees(item.totalCost - (item.price * target) / 100)} of cost.`
              : " — the cost is already low enough, the price is simply under it."}
          </p>
        )}

        {item.discountPct > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
            <p className="text-xs font-semibold text-amber-900">
              Sells in a combo at {item.discountPct}% off
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <MiniStat label="Realised price" value={formatNepaliRupees(item.effectivePrice)} />
              <MiniStat label="Margin" value={formatNepaliRupees(item.marginAtEffective)} tone={item.marginAtEffective >= 0 ? "ok" : "bad"} />
              <MiniStat label="Food cost" value={`${item.foodCostAtEffective.toFixed(1)}%`} tone={item.foodCostAtEffective <= target ? "ok" : item.foodCostAtEffective <= target * 1.15 ? "warn" : "bad"} />
            </div>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between text-xs font-semibold">
            <span className="uppercase tracking-wide text-ink-400">Recipe</span>
            <span className="text-ink-600">Kitchen target {target}% · line costs include wastage</span>
          </div>
          <div className="overflow-hidden rounded-xl border border-ink-100">
            <table className="w-full text-sm">
              <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-400">
                <tr>
                  <th className="px-3 py-2">Ingredient</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Unit cost</th>
                  <th className="px-3 py-2 text-right">Line cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {item.ingredients.map((i) => (
                  <tr key={i.id}>
                    <td className="px-3 py-2 font-medium text-ink-800">{i.name}</td>
                    <td className="px-3 py-2 text-right text-ink-500">{i.qty} {i.unit}</td>
                    <td className="px-3 py-2 text-right text-ink-500">Rs. {i.unitCost.toFixed(0)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-ink-900">Rs. {i.lineCost.toFixed(1)}</td>
                  </tr>
                ))}
                <tr className="bg-ink-50/60">
                  <td className="px-3 py-2 font-semibold" colSpan={3}>Recipe ingredients</td>
                  <td className="px-3 py-2 text-right font-semibold">Rs. {unitCost.toFixed(1)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2 text-ink-500" colSpan={3}>Packaging & overhead</td>
                  <td className="px-3 py-2 text-right font-semibold text-ink-900">Rs. {item.packagingCost.toFixed(1)}</td>
                </tr>
                <tr className="bg-brand-50/50">
                  <td className="px-3 py-2 font-bold text-ink-900" colSpan={3}>Total unit cost</td>
                  <td className="px-3 py-2 text-right font-bold text-ink-900">{formatNepaliRupees(item.totalCost)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 w-full max-w-[200px] overflow-hidden rounded-full bg-ink-100">
              <div
                className={cn("h-full rounded-full", st === "HEALTHY" ? "bg-green-500" : st === "ATTENTION" ? "bg-amber-500" : "bg-red-500")}
                style={{ width: `${Math.min(item.foodCostPct, 100)}%` }}
              />
            </div>
            <span className="text-sm font-bold text-ink-900">{item.foodCostPct.toFixed(1)}% food cost</span>
            <span className="ml-auto text-xs uppercase tracking-wide text-ink-400">status</span>
            <FoodCostStatusChip st={st} headroom={foodCostHeadroom(item.foodCostPct, target)} />
          </div>
        </div>

        <div className="rounded-xl bg-ink-50 px-3 py-2.5 text-xs text-ink-500">
          Demo note: prices and recipes come from the in-memory <code className="font-mono">store.recipes</code> and{" "}
          <code className="font-mono">ingredient_price_history</code>. Critical calculations run server-side on{" "}
          <code className="font-mono">GET /api/restaurant/foodcost</code>.
        </div>
      </div>
    </Modal>
  );
}

function MiniStat({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "ok" | "warn" | "bad" | "neutral" }) {
  return (
    <div className="rounded-xl border border-ink-100 p-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-ink-400">{label}</p>
      <p className={cn("mt-1 font-display text-lg font-bold", tone === "ok" ? "text-success" : tone === "warn" ? "text-amber-600" : tone === "bad" ? "text-danger" : "text-ink-900")}>
        {value}
      </p>
    </div>
  );
}