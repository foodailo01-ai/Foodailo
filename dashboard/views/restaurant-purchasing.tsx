"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn, formatNepaliRupees } from "@/lib/utils";
import { apiFetch, readClientSession } from "@/lib/api/client";
import { Truck, Users, Trash2, Plus, Send, PackageCheck, Wallet, XCircle, AlertTriangle, Scale, PackagePlus } from "lucide-react";

const ENTRY_UNITS = ["kg", "g", "L", "Ltr", "ml", "pcs", "packet", "bag", "bunch", "box", "unit"];
const ENTRY_CATEGORIES = ["General", "Vegetables", "Fruits", "Dairy", "Meat & Poultry", "Grains & Dry Goods", "Spices & Condiments", "Beverages", "Packaging", "Kitchen Supplies"];
const ENTRY_LOCATIONS = ["Dry store", "Chiller", "Freezer", "Pantry", "Bar", "Other"];

type POStatus = "DRAFT" | "SENT" | "RECEIVED" | "PAID" | "CANCELLED";

interface POItem {
  id: string;
  ingredientId: string;
  ingredientName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

interface PurchaseOrder {
  id: string;
  number: string;
  restaurantId: string;
  supplierId: string;
  supplierName: string;
  status: POStatus;
  items: POItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  orderedAt: string;
  receivedAt: string | null;
  paidAt: string | null;
  note: string | null;
}

interface SupplierRow {
  id: string;
  name: string;
  category: string;
  phone: string;
  orders: number;
  received: number;
  spend: number;
  outstanding: number;
}

interface IngredientRow {
  id: string;
  name: string;
  unit: string;
  purchasePrice: number;
  stock: number;
  lowStockThreshold: number;
  wastage: number;
}

interface WastageTxn {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: "WASTAGE";
  qty: number;
  at: string;
  note: string;
}

interface ProcurementData {
  purchaseOrders: PurchaseOrder[];
  suppliers: SupplierRow[];
  wastage: WastageTxn[];
  ingredients: IngredientRow[];
}

const STATUS_TONE: Record<POStatus, "neutral" | "info" | "success" | "warning" | "danger"> = {
  DRAFT: "neutral",
  SENT: "info",
  RECEIVED: "success",
  PAID: "success",
  CANCELLED: "danger",
};

type Tab = "purchases" | "suppliers" | "wastage";

export function PurchasingSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<ProcurementData | null>(null);
  const [tab, setTab] = React.useState<Tab>("purchases");
  const [poFilter, setPoFilter] = React.useState<"all" | "draft" | "sent" | "received">("all");
  const [poModal, setPoModal] = React.useState(false);
  const [stockInOpen, setStockInOpen] = React.useState(false);
  const [receivePo, setReceivePo] = React.useState<PurchaseOrder | null>(null);
  const [wasteModal, setWasteModal] = React.useState(false);
  const [supModal, setSupModal] = React.useState(false);

  const load = React.useCallback(() => {
    apiFetch<ProcurementData>(`restaurant/procurement?restaurantId=${rid}`).then(setData).catch(() => push("Failed to load procurement data.", "error"));
  }, [rid, push]);

  React.useEffect(load, [load]);

  const pos = (data?.purchaseOrders ?? []).filter((p) => p.status !== "CANCELLED");
  const poDue = pos.filter((p) => p.status === "SENT");
  const spend = pos.filter((p) => p.status === "RECEIVED" || p.status === "PAID").reduce((a, p) => a + p.total, 0);
  const wasteCost = (data?.wastage ?? []).reduce((a, t) => a + t.qty * priceOf(data?.ingredients ?? [], t.ingredientId), 0);
  const poCounts = { all: pos.length, draft: pos.filter((p) => p.status === "DRAFT").length, sent: pos.filter((p) => p.status === "SENT").length, received: pos.filter((p) => p.status === "RECEIVED" || p.status === "PAID").length };
  const visiblePos = poFilter === "all" ? pos : pos.filter((p) => (poFilter === "received" ? p.status === "RECEIVED" || p.status === "PAID" : p.status.toLowerCase() === poFilter));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Purchasing, suppliers & wastage</h2>
          <p className="mt-0.5 text-xs text-ink-400">Purchase orders land stock and live cost. Receive goods, pay suppliers, and control waste.</p>
        </div>
        <div className="flex gap-2">
          {tab === "purchases" && (
            <div className="flex gap-2">
              <button onClick={() => setStockInOpen(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2 text-sm font-bold text-ink-700 hover:border-brand-300 hover:text-brand-700">
                <PackagePlus className="h-4 w-4" /> Record stock in
              </button>
              <button onClick={() => setPoModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
                <Plus className="h-4 w-4" /> New purchase order
              </button>
            </div>
          )}
          {tab === "wastage" && (
            <button onClick={() => setWasteModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
              <Trash2 className="h-4 w-4" /> Log wastage
            </button>
          )}
          {tab === "suppliers" && (
            <button onClick={() => setSupModal(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
              <Plus className="h-4 w-4" /> Add supplier
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 rounded-xl bg-ink-50 p-1">
        {(["purchases", "suppliers", "wastage"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn("flex-1 rounded-lg px-3 py-1.5 text-sm font-bold capitalize transition-all", tab === t ? "bg-white text-ink-900 shadow-card" : "text-ink-400 hover:text-ink-700")}
          >
            {t}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Purchase orders" value={String(pos.length)} hint={`${pos.filter((p) => p.status === "DRAFT").length} draft · ${poDue.length} due`} icon={<Truck className="h-4 w-4" />} />
            <Stat label="Outstanding" value={formatNepaliRupees(poDue.reduce((a, p) => a + p.total, 0))} hint="awaiting delivery" icon={<PackageCheck className="h-4 w-4" />} tone="warn" />
            <Stat label="Spent (received)" value={formatNepaliRupees(spend)} hint="received goods" icon={<Wallet className="h-4 w-4" />} />
            <Stat label="Wastage cost" value={formatNepaliRupees(wasteCost)} hint="logged waste" icon={<AlertTriangle className="h-4 w-4" />} tone={wasteCost > 4000 ? "danger" : "neutral"} />
          </div>

          {tab === "purchases" && (
            <Card>
              <CardHeader>
                <CardTitle>Purchase orders</CardTitle>
                <CardDescription>From draft to paid — receiving goods posts stock IN and updates live ingredient cost.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "draft", "sent", "received"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setPoFilter(f)}
                      className={cn("rounded-full px-3 py-1 text-xs font-bold capitalize transition-all", poFilter === f ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-500 hover:bg-ink-200 hover:text-ink-800")}
                    >
                      {f} <span className="ml-0.5 opacity-60">{poCounts[f]}</span>
                    </button>
                  ))}
                </div>
                {visiblePos.map((po) => (
                  <div key={po.id} className="rounded-xl border border-ink-100 p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm font-bold text-ink-900">{po.number}</p>
                      <Badge tone={STATUS_TONE[po.status]}>{po.status.toLowerCase()}</Badge>
                      <p className="text-xs text-ink-400">{fmtDate(po.orderedAt)}</p>
                      <div className="ml-auto flex items-center gap-2">
                        <p className="font-display text-sm font-bold text-ink-900">{formatNepaliRupees(po.total)}</p>
                        {po.status === "DRAFT" && (
                          <button onClick={() => mutate(`restaurant/procurement/status`, { poId: po.id, status: "SENT" }, "Purchase order sent to supplier", load, push)} className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-brand-500">
                            <span className="inline-flex items-center gap-1"><Send className="h-3 w-3" /> Send</span>
                          </button>
                        )}
                        {po.status === "SENT" && (
                          <button onClick={() => setReceivePo(po)} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-green-500">
                            <PackageCheck className="h-3 w-3" /> Receive goods
                          </button>
                        )}
                        {po.status === "RECEIVED" && (
                          <button onClick={() => mutate(`restaurant/procurement/status`, { poId: po.id, status: "PAID" }, `${po.number} marked paid`, load, push)} className="inline-flex items-center gap-1 rounded-lg bg-ink-900 px-2.5 py-1 text-xs font-bold text-white hover:bg-ink-800">
                            <Wallet className="h-3 w-3" /> Mark paid
                          </button>
                        )}
                        {(po.status === "DRAFT" || po.status === "SENT") && (
                          <button onClick={() => mutate(`restaurant/procurement/status`, { poId: po.id, status: "CANCELLED" }, `${po.number} cancelled`, load, push)} className="rounded-lg border border-ink-200 px-2.5 py-1 text-xs font-semibold text-ink-500 hover:border-red-200 hover:text-danger">
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {po.items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between rounded-lg bg-ink-50/70 px-3 py-2 text-xs">
                          <span className="font-semibold text-ink-800">{it.ingredientName}</span>
                          <span className="text-ink-500">
                            {it.qty} {it.unit} × Rs. {it.unitPrice.toFixed(0)} = <b className="text-ink-800">Rs. {it.amount.toFixed(0)}</b>
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-ink-400">
                      {po.supplierName} · delivery Rs. {po.deliveryFee} · subtotal {formatNepaliRupees(po.subtotal)}
                      {po.note && <span className="italic"> · “{po.note}”</span>}
                    </p>
                  </div>
                ))}
                {visiblePos.length === 0 && <EmptyState icon={<Truck className="h-5 w-5" />} title={poFilter === "all" ? "No purchase orders yet" : `No ${poFilter} purchase orders`} description="Create your first purchase order to track supplier deliveries." action={<button onClick={() => setPoModal(true)} className="rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white">New purchase order</button>} />}
              </CardContent>
            </Card>
          )}

          {tab === "suppliers" && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.suppliers.map((s) => (
                <Card key={s.id} className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-lg">🏪</span>
                    <div>
                      <p className="font-semibold text-ink-900">{s.name}</p>
                      <p className="text-xs text-ink-400">{s.category} · {s.phone}</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-ink-50 px-2 py-1.5">
                      <p className="text-sm font-bold text-ink-900">{s.orders}</p>
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">orders</p>
                    </div>
                    <div className="rounded-lg bg-ink-50 px-2 py-1.5">
                      <p className="text-sm font-bold text-green-700">{s.received}</p>
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">received</p>
                    </div>
                    <div className="rounded-lg bg-ink-50 px-2 py-1.5">
                      <p className="text-sm font-bold text-ink-900">{formatNepaliRupees(s.spend, { compact: true })}</p>
                      <p className="text-[10px] uppercase tracking-wide text-ink-400">spend</p>
                    </div>
                  </div>
                  {s.outstanding > 0 && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                      <PackageCheck className="h-3.5 w-3.5" /> {formatNepaliRupees(s.outstanding)} awaiting delivery
                    </p>
                  )}
                </Card>
              ))}
              {data.suppliers.length === 0 && <EmptyState icon={<Users className="h-5 w-5" />} title="No suppliers yet" description="Add the farms and wholesalers you buy from." action={<button onClick={() => setSupModal(true)} className="rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white">Add supplier</button>} />}
            </div>
          )}

          {tab === "wastage" && (
            <Card>
              <CardHeader>
                <CardTitle>Wastage log</CardTitle>
                <CardDescription>Every kg or litre thrown away is money. Logging it keeps your true food cost honest.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5">
                  {data.wastage.map((t) => {
                    const p = priceOf(data.ingredients, t.ingredientId);
                    return (
                      <div key={t.id} className="flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600"><Trash2 className="h-4 w-4" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink-900">{t.ingredientName}</p>
                          <p className="text-xs text-ink-400">{fmtDateTime(t.at)} · {t.note}</p>
                        </div>
                        <p className="text-sm font-bold text-ink-900">{t.qty} {unitOf(data.ingredients, t.ingredientId)}</p>
                        <p className="w-24 text-right text-xs font-bold text-danger">-{formatNepaliRupees(Math.round(t.qty * p))}</p>
                      </div>
                    );
                  })}
                  {data.wastage.length === 0 && <EmptyState icon={<Trash2 className="h-5 w-5" />} title="Clean kitchen" description="No wastage logged. Keep it that way." action={<button onClick={() => setWasteModal(true)} className="rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white">Log wastage</button>} />}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <CreatePoModal open={poModal} onClose={() => setPoModal(false)} rid={rid} data={data} onSaved={() => { setPoModal(false); load(); }} push={push} />
      <StockInModal open={stockInOpen} onClose={() => setStockInOpen(false)} rid={rid} data={data} onSaved={() => { setStockInOpen(false); load(); }} push={push} />
      <ReceiveModal po={receivePo} onClose={() => setReceivePo(null)} onSaved={() => { setReceivePo(null); load(); }} push={push} />
      <WasteModal open={wasteModal} onClose={() => setWasteModal(false)} rid={rid} data={data} onSaved={() => { setWasteModal(false); load(); }} push={push} />
      <AddSupplierModal open={supModal} onClose={() => setSupModal(false)} rid={rid} onSaved={() => { setSupModal(false); load(); }} push={push} />
    </div>
  );
}

function priceOf(ingredients: IngredientRow[], id: string) {
  return ingredients.find((i) => i.id === id)?.purchasePrice ?? 0;
}
function unitOf(ingredients: IngredientRow[], id: string) {
  return ingredients.find((i) => i.id === id)?.unit ?? "";
}

function mutate(url: string, body: Record<string, unknown>, msg: string, reload: () => void, push: (m: string, k?: "error") => void) {
  apiFetch<unknown>(url, { method: "POST", body: JSON.stringify(body) }).then(() => { push(msg); reload(); }).catch(() => push("Request failed.", "error"));
}

function Stat({ label, value, hint, icon, tone }: { label: string; value: string; hint: string; icon: React.ReactNode; tone?: "neutral" | "warn" | "danger" }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-ink-500">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", tone === "warn" ? "bg-amber-50 text-amber-600" : tone === "danger" ? "bg-red-50 text-danger" : "bg-brand-50 text-brand-600")}>{icon}</span>
      </div>
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}
function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function CreatePoModal({ open, onClose, rid, data, onSaved, push }: { open: boolean; onClose: () => void; rid: string; data: ProcurementData | null; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [supplierId, setSupplierId] = React.useState("");
  const [note, setNote] = React.useState("");
  const [lines, setLines] = React.useState<{ ingredientId: string; qty: number }[]>([{ ingredientId: "", qty: 5 }]);

  React.useEffect(() => {
    if (open && data?.suppliers.length) setSupplierId((s) => s || data.suppliers[0].id);
    if (open) setLines([{ ingredientId: data?.ingredients[0]?.id ?? "", qty: 5 }]);
  }, [open, data]);

  const ingr = data?.ingredients ?? [];
  const amount = (l: { ingredientId: string; qty: number }) => {
    const ing = ingr.find((i) => i.id === l.ingredientId);
    return ing ? Math.round(l.qty * ing.purchasePrice) : 0;
  };
  const subtotal = lines.reduce((a, l) => a + amount(l), 0);
  const fee = subtotal > 4000 ? 0 : 100;

  const save = () => {
    const items = lines.filter((l) => l.ingredientId && l.qty > 0).map((l) => {
      const ing = ingr.find((i) => i.id === l.ingredientId);
      return { ingredientId: l.ingredientId, qty: l.qty, unitPrice: ing?.purchasePrice };
    });
    if (!items.length || !supplierId) return push("Pick a supplier and at least one item.", "error");
    apiFetch<{ purchaseOrder: PurchaseOrder }>("restaurant/procurement", { method: "POST", body: JSON.stringify({ restaurantId: rid, supplierId, note, deliveryFee: fee, items }) })
      .then(() => { push(`Draft saved — ${items.length} line(s). Send it when ready.`); onSaved(); })
      .catch(() => push("Could not create purchase order.", "error"));
  };

  return (
    <Modal open={open} onClose={onClose} title="New purchase order" size="lg" footer={
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-500">
          Subtotal <b className="text-ink-900">{formatNepaliRupees(subtotal)}</b> + delivery <b className="text-ink-900">{formatNepaliRupees(fee)}</b> ={" "}
          <b className="font-display text-ink-900">{formatNepaliRupees(subtotal + fee)}</b>
        </p>
        <button onClick={save} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">Save draft</button>
      </div>
    }>
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Supplier</label>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm font-medium text-ink-800">
            {(data?.suppliers ?? []).map((s) => (
              <option key={s.id} value={s.id}>{s.name} — {s.category}</option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border border-ink-100">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-400">
              <tr>
                <th className="px-3 py-2">Ingredient</th>
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2 text-right">Unit cost</th>
                <th className="px-3 py-2 text-right">Amount</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {lines.map((l, i) => {
                const ing = ingr.find((x) => x.id === l.ingredientId);
                return (
                  <tr key={i}>
                    <td className="px-3 py-2">
                      <select value={l.ingredientId} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, ingredientId: e.target.value } : x)))} className="w-full rounded-lg border border-ink-200 bg-white px-2 py-1.5 text-xs font-medium">
                        {ingr.map((x) => (
                          <option key={x.id} value={x.id}>{x.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input type="number" min={0.1} step={0.5} value={l.qty} onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} className="w-20 rounded-lg border border-ink-200 px-2 py-1.5 text-xs" />
                      <span className="ml-1 text-[10px] text-ink-400">{ing?.unit}</span>
                    </td>
                    <td className="px-3 py-2 text-right text-xs text-ink-500">Rs. {ing?.purchasePrice.toFixed(0) ?? "—"}</td>
                    <td className="px-3 py-2 text-right text-xs font-semibold text-ink-900">Rs. {amount(l).toFixed(0)}</td>
                    <td className="px-2 py-2 text-right">
                      <button onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} className="rounded-lg p-1 text-ink-300 hover:text-danger"><XCircle className="h-4 w-4" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button onClick={() => setLines((ls) => [...ls, { ingredientId: "", qty: 5 }])} className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-500">
          <Plus className="h-3.5 w-3.5" /> Add line item
        </button>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for supplier (optional)" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        <p className="text-xs text-ink-400">Demo: "Send" emits the purchase order to the mock supplier. "Receive goods" posts stock IN and updates the live ingredient cost used by the food cost engine.</p>
      </div>
    </Modal>
  );
}

function StockInModal({ open, onClose, rid, data, onSaved, push }: { open: boolean; onClose: () => void; rid: string; data: ProcurementData | null; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState({ supplierId: "", invoiceNo: "", ingredientId: "", category: "", qty: "", unit: "", rate: "", batchNo: "", expiryDate: "", storageLocation: "Dry store", approvedBy: "" });
  const suppliers = data?.suppliers ?? [];
  const ingredients = data?.ingredients ?? [];
  const me = readClientSession()?.name ?? "You";
  const amount = form.qty && Number(form.qty) > 0 && Number(form.rate) >= 0 ? Math.round(Number(form.qty) * Number(form.rate)) : 0;

  React.useEffect(() => {
    if (open) setForm({ supplierId: suppliers[0]?.id ?? "", invoiceNo: "", ingredientId: "", category: suppliers[0]?.category ?? "", qty: "", unit: ingredients[0]?.unit ?? "kg", rate: String(ingredients[0]?.purchasePrice ?? ""), batchNo: "", expiryDate: "", storageLocation: "Dry store", approvedBy: "" });
  }, [open, suppliers, ingredients]);

  const save = () => {
    if (!form.ingredientId || !(Number(form.qty) > 0) || form.rate === "" || Number(form.rate) < 0) return push("Pick an item, quantity and purchase rate.", "error");
    setSaving(true);
    apiFetch<{ entry: any }>("restaurant/inventory/purchase-entry", {
      method: "POST",
      body: JSON.stringify({
        restaurantId: rid, supplierId: form.supplierId, invoiceNo: form.invoiceNo, ingredientId: form.ingredientId,
        category: form.category, qty: Number(form.qty), unit: form.unit, rate: Number(form.rate),
        batchNo: form.batchNo, expiryDate: form.expiryDate || null, storageLocation: form.storageLocation, approvedBy: form.approvedBy,
      }),
    })
      .then((r) => { push(`Stock in recorded — ${r.entry?.entryNo} · ${formatNepaliRupees(amount)}`); onSaved(); })
      .catch(() => push("Could not save the purchase entry.", "error"))
      .finally(() => setSaving(false));
  };

  return (
    <Modal open={open} onClose={onClose} title="Stock In / Purchase Entry" size="lg" footer={
      <div className="flex w-full items-center justify-between gap-2">
        <p className="text-xs text-ink-400">
          Total amount <b className="text-ink-800">{formatNepaliRupees(amount)}</b> · stock posts IN and live purchase rate updates.
        </p>
        <div className="flex gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={save} disabled={saving} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            {saving ? "Saving…" : "Save entry"}
          </button>
        </div>
      </div>
    }>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Supplier *</label>
            <select value={form.supplierId} onChange={(e) => {
              const s = suppliers.find((x) => x.id === e.target.value);
              setForm({ ...form, supplierId: e.target.value, category: s?.category ?? form.category });
            }} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name} — {s.category}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Invoice / Bill No.</label>
            <input value={form.invoiceNo} placeholder="e.g. INV-2301" onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Item *</label>
            <select value={form.ingredientId} onChange={(e) => {
              const i2 = ingredients.find((x) => x.id === e.target.value);
              setForm({ ...form, ingredientId: e.target.value, unit: i2?.unit ?? form.unit, rate: String(i2?.purchasePrice ?? form.rate) });
            }} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              <option value="">Select an item…</option>
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>{i.name} ({i.unit}) — {i.stock} in stock @ Rs. {i.purchasePrice.toFixed(0)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {ENTRY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Quantity *</label>
            <input type="number" min={0} step="0.001" value={form.qty} placeholder="0" onChange={(e) => setForm({ ...form, qty: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Unit *</label>
            <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {ENTRY_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              {!ENTRY_UNITS.includes(form.unit) && form.unit && <option value={form.unit}>{form.unit}</option>}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Purchase Rate (Rs.) *</label>
            <input type="number" min={0} step="0.01" value={form.rate} placeholder="0.00" onChange={(e) => setForm({ ...form, rate: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
        </div>
        <p className="rounded-lg bg-ink-50/70 px-3 py-2 text-xs text-ink-500">
          Total amount: <b className="text-ink-800">{formatNepaliRupees(amount)}</b> = {form.qty || "0"} × {formatNepaliRupees(Number(form.rate) || 0)}/unit
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Batch / Lot No.</label>
            <input value={form.batchNo} placeholder="e.g. B-2024-10" onChange={(e) => setForm({ ...form, batchNo: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Expiry Date</label>
            <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Storage Location</label>
            <select value={form.storageLocation} onChange={(e) => setForm({ ...form, storageLocation: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
              {ENTRY_LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Entered By</label>
            <div className="flex h-10 items-center rounded-xl border border-ink-200 bg-ink-50 px-3 text-sm font-semibold text-ink-700">{me}</div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Approved By</label>
            <input value={form.approvedBy} placeholder="e.g. Sita Adhikari" onChange={(e) => setForm({ ...form, approvedBy: e.target.value })} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function ReceiveModal({ po, onClose, onSaved, push }: { po: PurchaseOrder | null; onClose: () => void; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  if (!po) return null;
  const receive = () => {
    apiFetch<{ purchaseOrder: PurchaseOrder }>("restaurant/procurement/receive", { method: "POST", body: JSON.stringify({ poId: po.id }) })
      .then((r) => {
        const items = r.purchaseOrder.items.map((it) => `${it.ingredientName} +${it.qty}${it.unit} @ Rs. ${it.unitPrice.toFixed(0)}`).join(", ");
        push(`Received ${r.purchaseOrder.number}. Stock in: ${items}`);
        onSaved();
      })
      .catch(() => push("Receive failed.", "error"));
  };
  return (
    <Modal open={!!po} onClose={onClose} title={`Receive ${po.number}`} size="md"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <p className="text-sm text-ink-500">Updates stock + live ingredient cost.</p>
          <button onClick={receive} className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-500">
            <PackageCheck className="h-4 w-4" /> Receive goods
          </button>
        </div>
      }>
      <p className="text-sm text-ink-500">Supplier: <b className="text-ink-900">{po.supplierName}</b> · total {formatNepaliRupees(po.total)}</p>
      <div className="mt-3 space-y-2">
        {po.items.map((it) => (
          <div key={it.id} className="flex items-center justify-between rounded-xl border border-ink-100 px-3 py-2.5 text-sm">
            <span className="font-semibold text-ink-800">{it.ingredientName}</span>
            <span className="text-ink-500">{it.qty}{it.unit} × Rs. {it.unitPrice.toFixed(0)}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 rounded-lg bg-brand-50 p-2.5 text-xs text-brand-800">Receiving sets this supplier pack price as your new ingredient cost — the Food Cost tab will recompute instantly.</p>
    </Modal>
  );
}

function WasteModal({ open, onClose, rid, data, onSaved, push }: { open: boolean; onClose: () => void; rid: string; data: ProcurementData | null; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [ingredientId, setIngredientId] = React.useState("");
  const [qty, setQty] = React.useState(1);
  const [reason, setReason] = React.useState("Daily waste");
  const ingr = data?.ingredients ?? [];
  const ing = ingr.find((i) => i.id === ingredientId);

  React.useEffect(() => {
    if (open && ingr.length) setIngredientId((x) => x || ingr[0].id);
  }, [open, ingr]);

  const save = () => {
    if (!ingredientId || qty <= 0) return push("Pick an ingredient and quantity.", "error");
    const cost = Math.round(qty * (ing?.purchasePrice ?? 0));
    apiFetch<{ cost: number }>("restaurant/wastage", { method: "POST", body: JSON.stringify({ restaurantId: rid, ingredientId, qty, reason }) })
      .then((r) => { push(`Wastage logged — Rs. ${r.cost} written off.`); onSaved(); })
      .catch(() => push("Could not log wastage.", "error"));
  };

  return (
    <Modal open={open} onClose={onClose} title="Log wastage" size="sm" footer={
      <div className="flex w-full items-center justify-between gap-3">
        <p className="text-sm text-ink-500">Cost at today's price: <b className="text-danger">{formatNepaliRupees(Math.round(qty * (ing?.purchasePrice ?? 0)))}</b></p>
        <button onClick={save} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Log waste</button>
      </div>
    }>
      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Ingredient</label>
          <select value={ingredientId} onChange={(e) => setIngredientId(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {ingr.map((x) => (
              <option key={x.id} value={x.id}>{x.name} · stock {x.stock}{x.unit}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Quantity ({ing?.unit})</label>
          <input type="number" min={0} step={0.5} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Reason</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {["Daily waste", "Spoilage", "Burnt batch", "Expired stock", "Staff meals", "Dropage"].map((r2) => (
              <option key={r2} value={r2}>{r2}</option>
            ))}
          </select>
        </div>
        <p className="text-xs text-ink-400"><Scale className="mr-1 inline h-3.5 w-3.5" /> Foodailo deducts this from stock so your food cost stays honest.</p>
      </div>
    </Modal>
  );
}

function AddSupplierModal({ open, onClose, rid, onSaved, push }: { open: boolean; onClose: () => void; rid: string; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("Vegetables");
  const [phone, setPhone] = React.useState("");
  const save = () => {
    if (!name.trim()) return push("Supplier name is required.", "error");
    apiFetch("restaurant/suppliers", { method: "POST", body: JSON.stringify({ restaurantId: rid, name: name.trim(), category, phone }) })
      .then(() => { push(`${name.trim()} added to supplier directory.`); onSaved(); setName(""); setPhone(""); })
      .catch(() => push("Could not add supplier.", "error"));
  };
  return (
    <Modal open={open} onClose={onClose} title="Add supplier" size="sm" footer={
      <div className="flex w-full justify-end gap-2">
        <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
        <button onClick={save} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">Add supplier</button>
      </div>
    }>
      <div className="space-y-3">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Supplier name" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
          {["Vegetables", "Chicken", "Grains", "Dairy", "Spices", "Packaging", "General"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
    </Modal>
  );
}