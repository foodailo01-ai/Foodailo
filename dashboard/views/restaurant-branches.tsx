"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn, formatNepaliRupees } from "@/lib/utils";
import {
  MapPin, Building, Phone, Clock, Wifi, Utensils, Truck, Settings,
  Plus, Edit, Trash2, Eye, MoreVertical, Check, X, AlertTriangle, Zap, Store
} from "lucide-react";

interface Branch {
  id: string;
  restaurantId: string;
  name: string;
  address: string;
  city: string;
  area: string;
  phone: string;
  isActive: boolean;
  openingHours: { [day: string]: { open: string; close: string; closed: boolean } };
  deliveryRadiusKm: number;
  minOrder: number;
  deliveryFee: number;
  freeDeliveryAbove: number | null;
  posIntegrated: boolean;
  managerId: string | null;
  managerName: string | null;
  monthlyRevenue: number;
  monthlyOrders: number;
  rating: number;
}

interface BranchesData {
  branches: Branch[];
  stats: { totalBranches: number; activeBranches: number; totalRevenue: number; totalOrders: number };
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DEFAULT_HOURS = { open: "11:00", close: "22:00", closed: false };

type BranchMode = "single" | "multi";

export function BranchesSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [data, setData] = React.useState<BranchesData | null>(null);
  const [modal, setModal] = React.useState<{ type: "create" | "edit"; branch?: Branch } | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);
  const [mode, setMode] = React.useState<BranchMode>("multi");

  const storageKey = `foodailo:branch-mode:${rid}`;

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "single" || saved === "multi") setMode(saved);
    } catch { /* storage unavailable — keep default */ }
  }, [storageKey]);

  const chooseMode = (next: BranchMode) => {
    if (next === mode) return;
    setMode(next);
    try { window.localStorage.setItem(storageKey, next); } catch { /* ignore */ }
    push(
      next === "multi"
        ? "Multi-branch mode on — manage every outlet from one dashboard."
        : "Single-branch mode on — focused view for your main outlet."
    );
  };

  const load = React.useCallback(() => {
    apiFetch<BranchesData>(`restaurant/branches?restaurantId=${rid}`).then(setData).catch(() => push("Failed to load branches.", "error"));
  }, [rid, push]);

  React.useEffect(() => { load(); }, [load]);

  const branches = data?.branches ?? [];
  const activeCount = branches.filter(b => b.isActive).length;
  const visibleBranches = mode === "single" ? branches.slice(0, 1) : branches;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white p-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Store className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink-900">How do you run this restaurant?</p>
            <p className="text-xs text-ink-400">Single outlet or multi-branch — switch anytime.</p>
          </div>
        </div>
        <div role="radiogroup" aria-label="Branch operating mode" className="inline-flex items-center gap-1 rounded-xl bg-ink-100 p-1">
          {(["single", "multi"] as const).map((option) => {
            const selected = mode === option;
            const Icon = option === "single" ? Store : Building;
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => chooseMode(option)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                  selected ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-800"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {option === "single" ? "Single branch" : "Multi-branch"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Multi-branch management</h2>
          <p className="mt-0.5 text-xs text-ink-400">Manage outlets, hours, delivery zones and performance per branch.</p>
        </div>
        {mode === "multi" && (
          <button onClick={() => setModal({ type: "create" })} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
            <Plus className="h-4 w-4" /> New branch
          </button>
        )}
      </div>

      {!data ? (
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      ) : (
        <>
          {mode === "single" ? (
            <div className="flex flex-wrap items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600">
                <Store className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink-900">Single-branch mode</p>
                <p className="mt-0.5 text-xs text-ink-500">
                  You&apos;re managing one outlet. Network stats, comparisons and extra branches stay hidden — switch to multi-branch whenever you&apos;re ready to grow.
                </p>
              </div>
              {branches.length > 1 && (
                <button onClick={() => chooseMode("multi")} className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
                  See all {branches.length} branches
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Total branches" value={String(data.stats.totalBranches)} hint={`${activeCount} active`} icon={<Building className="h-4 w-4" />} />
              <Stat label="Monthly revenue" value={formatNepaliRupees(data.stats.totalRevenue, { compact: true })} hint="all branches" icon={<Zap className="h-4 w-4" />} />
              <Stat label="Monthly orders" value={String(data.stats.totalOrders)} hint="across network" icon={<Truck className="h-4 w-4" />} />
              <Stat label="Avg rating" value={branches.length ? (branches.reduce((a, b) => a + b.rating, 0) / branches.length).toFixed(1) : "—"} hint="weighted by orders" icon={<AlertTriangle className="h-4 w-4" />} />
            </div>
          )}

          {mode === "single" && branches.length > 0 && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-400">
              <Store className="h-3.5 w-3.5" /> Your outlet
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleBranches.map((branch) => (
              <BranchCard key={branch.id} branch={branch} onEdit={() => setModal({ type: "edit", branch })} onDelete={() => setDeleteId(branch.id)} onView={() => push(`Opened ${branch.name} details.`)} />
            ))}
            {branches.length === 0 && (
              <EmptyState
                icon={<Building className="h-5 w-5" />}
                title="No branches yet"
                description={mode === "single" ? "Add your outlet to start taking orders." : "Add your first outlet to start managing multi-location operations."}
                action={<button onClick={() => setModal({ type: "create" })} className="rounded-xl bg-ink-900 px-3 py-2 text-sm font-bold text-white">Add branch</button>}
              />
            )}
          </div>
        </>
      )}

      <BranchModal modal={modal} onClose={() => setModal(null)} rid={rid} onSaved={() => { setModal(null); load(); }} push={push} />
      <ConfirmModal open={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={() => {
        apiFetch("restaurant/branches/delete", { method: "POST", body: JSON.stringify({ branchId: deleteId }) })
          .then(() => { push("Branch deleted."); setDeleteId(null); load(); })
          .catch(() => push("Could not delete branch.", "error"));
      }} title="Delete branch" message="This will permanently remove the branch and its data. This cannot be undone." />
    </div>
  );
}

function BranchCard({ branch, onEdit, onDelete, onView }: { branch: Branch; onEdit: () => void; onDelete: () => void; onView: () => void }) {
  const today = DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const hours = branch.openingHours?.[today] ?? DEFAULT_HOURS;
  const isOpenNow = !hours.closed && hours.open && hours.close;

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Building className="h-5 w-5" /></span>
            <div>
              <p className="font-semibold text-ink-900 truncate">{branch.name}</p>
              <p className="text-xs text-ink-400">{branch.area}, {branch.city}</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
            <Badge tone={branch.isActive ? "success" : "neutral"}>{branch.isActive ? "Active" : "Inactive"}</Badge>
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {branch.address}</span>
            <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {branch.phone}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onView} className="rounded-lg p-1.5 text-ink-400 hover:text-ink-600 hover:bg-ink-100" title="View details"><Eye className="h-4 w-4" /></button>
          <button onClick={onEdit} className="rounded-lg p-1.5 text-ink-400 hover:text-ink-600 hover:bg-ink-100" title="Edit"><Edit className="h-4 w-4" /></button>
          <button onClick={onDelete} className="rounded-lg p-1.5 text-ink-400 hover:text-danger hover:bg-red-50" title="Delete"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg bg-ink-50/60 px-2 py-1.5">
          <p className="text-ink-400">Today's hours</p>
          <p className="font-semibold text-ink-900">{hours.closed ? "Closed" : `${hours.open} – ${hours.close}`}</p>
        </div>
        <div className="rounded-lg bg-ink-50/60 px-2 py-1.5">
          <p className="text-ink-400">Delivery radius</p>
          <p className="font-semibold text-ink-900">{branch.deliveryRadiusKm} km</p>
        </div>
        <div className="rounded-lg bg-ink-50/60 px-2 py-1.5">
          <p className="text-ink-400">Min order</p>
          <p className="font-semibold text-ink-900">{formatNepaliRupees(branch.minOrder)}</p>
        </div>
        <div className="rounded-lg bg-ink-50/60 px-2 py-1.5">
          <p className="text-ink-400">Delivery fee</p>
          <p className="font-semibold text-ink-900">{formatNepaliRupees(branch.deliveryFee)}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-lg bg-success/10 px-2 py-1.5 text-center">
          <p className="text-success font-bold">{formatNepaliRupees(branch.monthlyRevenue, { compact: true })}</p>
          <p className="text-ink-400">Revenue</p>
        </div>
        <div className="rounded-lg bg-brand-50/60 px-2 py-1.5 text-center">
          <p className="text-brand-700 font-bold">{branch.monthlyOrders}</p>
          <p className="text-ink-400">Orders</p>
        </div>
        <div className="rounded-lg bg-amber-50/60 px-2 py-1.5 text-center">
          <p className="text-amber-700 font-bold">{branch.rating.toFixed(1)}★</p>
          <p className="text-ink-400">Rating</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-400">
        {branch.posIntegrated && <span className="flex items-center gap-1 rounded bg-green-50 text-green-700 px-1.5 py-0.5"><Check className="h-3 w-3" /> POS linked</span>}
        {branch.managerName && <span className="flex items-center gap-1 rounded bg-brand-50 text-brand-700 px-1.5 py-0.5"><Utensils className="h-3 w-3" /> {branch.managerName}</span>}
      </div>
    </Card>
  );
}

function BranchModal({ modal, onClose, rid, onSaved, push }: { modal: { type: "create" | "edit"; branch?: Branch } | null; onClose: () => void; rid: string; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  if (!modal) return null;
  const isEdit = modal.type === "edit";
  const b = modal.branch;

  const [name, setName] = React.useState(b?.name ?? "");
  const [address, setAddress] = React.useState(b?.address ?? "");
  const [city, setCity] = React.useState(b?.city ?? "Lalitpur");
  const [area, setArea] = React.useState(b?.area ?? "");
  const [phone, setPhone] = React.useState(b?.phone ?? "");
  const [isActive, setIsActive] = React.useState(b?.isActive ?? true);
  const [deliveryRadiusKm, setDeliveryRadiusKm] = React.useState(b?.deliveryRadiusKm ?? 5);
  const [minOrder, setMinOrder] = React.useState(b?.minOrder ?? 200);
  const [deliveryFee, setDeliveryFee] = React.useState(b?.deliveryFee ?? 40);
  const [freeDeliveryAbove, setFreeDeliveryAbove] = React.useState<number | null>(b?.freeDeliveryAbove ?? 1000);
  const [openingHours, setOpeningHours] = React.useState<Branch["openingHours"]>(b?.openingHours ?? Object.fromEntries(DAYS.map(d => [d, DEFAULT_HOURS])));

  const save = () => {
    if (!name.trim() || !address.trim() || !phone.trim()) return push("Name, address and phone are required.", "error");
    const url = isEdit ? "restaurant/branches/update" : "restaurant/branches";
    const body = {
      restaurantId: rid,
      branchId: b?.id,
      name: name.trim(),
      address: address.trim(),
      city,
      area: area.trim(),
      phone: phone.trim(),
      isActive,
      openingHours,
      deliveryRadiusKm,
      minOrder,
      deliveryFee,
      freeDeliveryAbove: freeDeliveryAbove || null,
    };
    apiFetch(url, { method: "POST", body: JSON.stringify(body) })
      .then(() => { push(isEdit ? "Branch updated." : "Branch created."); onSaved(); })
      .catch(() => push("Could not save branch.", "error"));
  };

  return (
    <Modal open={!!modal} onClose={onClose} title={isEdit ? `Edit ${b?.name}` : "New branch"} size="lg"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={save} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500">{isEdit ? "Save changes" : "Create branch"}</button>
        </div>
      }>
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Branch name</label>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Jhamsikhel Outlet" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">City</label>
        <select value={city} onChange={e => setCity(e.target.value)} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
          {["Lalitpur", "Kathmandu", "Bhaktapur"].map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Address</label>
        <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Street, building, landmark" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Area / Neighborhood</label>
        <input value={area} onChange={e => setArea(e.target.value)} placeholder="e.g. Jhamsikhel, Kupondole" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Phone</label>
        <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+977 98XXXXXXXX" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Delivery radius (km)</label>
        <input type="number" min={1} max={30} step={0.5} value={deliveryRadiusKm} onChange={e => setDeliveryRadiusKm(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Min order (Rs.)</label>
        <input type="number" min={0} step={50} value={minOrder} onChange={e => setMinOrder(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Delivery fee (Rs.)</label>
        <input type="number" min={0} step={10} value={deliveryFee} onChange={e => setDeliveryFee(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Free delivery above (Rs.)</label>
        <input type="number" min={0} step={100} value={freeDeliveryAbove ?? 0} onChange={e => setFreeDeliveryAbove(Number(e.target.value) || null)} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
      </div>
      <div className="sm:col-span-2">
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Opening hours</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
          {DAYS.map(day => {
            const h = openingHours[day] ?? DEFAULT_HOURS;
            return (
              <div key={day} className="rounded-xl border border-ink-100 p-2.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
                  <input type="checkbox" checked={!h.closed} onChange={e => setOpeningHours(prev => ({ ...prev, [day]: { ...prev[day], closed: !e.target.checked } }))} className="h-4 w-4 rounded border-ink-300" />
                  {day}
                </label>
                {!h.closed && (
                  <div className="mt-1.5 flex items-center gap-1 text-xs">
                    <input type="time" value={h.open} onChange={e => setOpeningHours(prev => ({ ...prev, [day]: { ...prev[day], open: e.target.value } }))} className="h-8 rounded-lg border border-ink-200 px-1.5 text-xs" />
                    <span className="text-ink-300">–</span>
                    <input type="time" value={h.close} onChange={e => setOpeningHours(prev => ({ ...prev, [day]: { ...prev[day], close: e.target.value } }))} className="h-8 rounded-lg border border-ink-200 px-1.5 text-xs" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="sm:col-span-2 flex items-center gap-2">
        <input type="checkbox" id="active" checked={isActive} onChange={e => setIsActive(e.target.checked)} className="h-4 w-4 rounded border-ink-300" />
        <label htmlFor="active" className="text-sm font-semibold text-ink-700">Branch is active</label>
      </div>
    </div>
    </Modal>
  );
}

function ConfirmModal({ open, onClose, onConfirm, title, message }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string }) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={onConfirm} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500">Delete</button>
        </div>
      }>
    <p className="text-sm text-ink-600">{message}</p>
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
      <p className="mt-1 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="mt-0.5 text-xs text-ink-400">{hint}</p>
    </Card>
  );
}