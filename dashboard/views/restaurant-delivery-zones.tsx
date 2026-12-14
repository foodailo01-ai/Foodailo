"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatNepaliRupees } from "@/lib/utils";
import { MapPin, Truck, Wallet, Target } from "lucide-react";

function useFetch<T>(path: string, key: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [loading, setLoading] = React.useState(true);
  const load = React.useCallback(() => {
    let alive = true;
    setLoading(true);
    apiFetch<T>(path)
      .then((d) => alive && setData(d))
      .catch(() => alive && setData(null))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [path]);
  React.useEffect(() => load(), [load]);
  return { data, loading, load };
}

export function DeliveryZonesSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const { data, loading, load } = useFetch<{ branches: any[] }>(`restaurant/branches?restaurantId=${rid}`, `dz-${rid}`);
  const [edit, setEdit] = React.useState<any | null>(null);
  const branches = data?.branches ?? [];

  const save = (b: any, vals: { deliveryRadiusKm: number; deliveryFee: number; freeDeliveryAbove: number }) => {
    apiFetch("restaurant/branches/update", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, branchId: b.id, deliveryRadiusKm: vals.deliveryRadiusKm, deliveryFee: vals.deliveryFee, freeDeliveryAbove: vals.freeDeliveryAbove }),
    })
      .then(() => { push(`${b.name} delivery policy updated.`); load(); setEdit(null); })
      .catch(() => push("Could not update zones.", "error"));
  };

  return (
    <>
      <SectionHeader title="Delivery zones" sub="Coverage radius, fees and free-delivery thresholds per branch" />
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Coverage points", value: String(branches.length), hint: `${branches.filter((b) => b.isActive).length} active`, icon: <MapPin className="h-4 w-4" />, accent: true },
            { label: "Avg radius", value: `${Math.round((branches.reduce((a, b) => a + (b.deliveryRadiusKm ?? 5), 0) / Math.max(branches.length, 1))) || 5} km`, hint: "delivery promise", icon: <Target className="h-4 w-4" /> },
            { label: "Delivery fee", value: `Rs. ${branches[0]?.deliveryFee ?? 40}`, hint: "free above threshold", icon: <Truck className="h-4 w-4" /> },
            { label: "Free above", value: `Rs. ${(branches[0]?.freeDeliveryAbove ?? 1000).toLocaleString()}`, hint: "free delivery threshold", icon: <Wallet className="h-4 w-4" /> },
          ]} />

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {branches.map((b) => (
              <Card key={b.id}>
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div>
                    <CardTitle>{b.name}</CardTitle>
                    <CardDescription>{b.address}</CardDescription>
                  </div>
                  <Badge tone={b.isActive ? "success" : "neutral"}>{b.isActive ? "Active" : "Offline"}</Badge>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <ZoneRow label="Coverage radius" value={`${b.deliveryRadiusKm ?? 5} km`} />
                  <ZoneRow label="Delivery fee" value={`Rs. ${b.deliveryFee ?? 40}`} />
                  <ZoneRow label="Free delivery above" value={`Rs. ${(b.freeDeliveryAbove ?? 1000).toLocaleString()}`} />
                  <ZoneRow label="Min order" value={`Rs. ${(b.minOrder ?? 250).toLocaleString()}`} />
                  <Button size="sm" variant="outline" className="w-full" onClick={() => setEdit(b)}>Edit policy</Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {edit && <EditZoneModal branch={edit} onClose={() => setEdit(null)} onSave={(v) => save(edit, v)} />}
    </>
  );
}

function EditZoneModal({ branch, onClose, onSave }: { branch: any; onClose: () => void; onSave: (v: { deliveryRadiusKm: number; deliveryFee: number; freeDeliveryAbove: number }) => void }) {
  const [radius, setRadius] = React.useState(branch.deliveryRadiusKm ?? 5);
  const [fee, setFee] = React.useState(branch.deliveryFee ?? 40);
  const [freeAbove, setFreeAbove] = React.useState(branch.freeDeliveryAbove ?? 1000);
  return (
    <Modal open onClose={onClose} title={`${branch.name} — delivery policy`} size="sm" footer={
      <div className="flex w-full justify-end gap-2">
        <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
        <button onClick={() => onSave({ deliveryRadiusKm: radius, deliveryFee: fee, freeDeliveryAbove: freeAbove })} className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-bold text-white hover:bg-ink-800">Save policy</button>
      </div>
    }>
      <div className="space-y-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Coverage radius (km)</label>
          <input type="number" min={1} max={30} step={0.5} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Delivery fee (Rs.)</label>
          <input type="number" min={0} step={10} value={fee} onChange={(e) => setFee(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Free delivery above (Rs.)</label>
          <input type="number" min={0} step={100} value={freeAbove} onChange={(e) => setFreeAbove(Number(e.target.value))} className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <p className="text-xs text-ink-400"><Truck className="mr-1 inline h-3.5 w-3.5" />Checkout shows these fees and thresholds instantly — orders below Rs. 600 still pay the fee server-side.</p>
      </div>
    </Modal>
  );
}

function ZoneRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-500">{label}</span>
      <span className="font-semibold text-ink-900">{value}</span>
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