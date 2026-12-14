"use client";

import * as React from "react";
import { Briefcase, Check, Home, MapPin, Phone, Plus, Star, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/forms";
import { cn } from "@/lib/utils";
import type { SavedAddress } from "@/lib/customer-prefs";

function AddressIcon({ label }: { label: string }) {
  const l = label.toLowerCase();
  if (l.includes("home")) return <Home className="h-4 w-4" />;
  if (l.includes("office") || l.includes("work")) return <Briefcase className="h-4 w-4" />;
  return <MapPin className="h-4 w-4" />;
}

export function AddressPicker({
  addresses,
  selectedId,
  onSelect,
  onAdd,
  onDelete,
  onSetDefault,
}: {
  addresses: SavedAddress[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: (address: Omit<SavedAddress, "id">) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}) {
  const [adding, setAdding] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [form, setForm] = React.useState({
    label: "Home",
    line: "",
    area: "",
    city: "Kathmandu",
    phone: "",
    notes: "",
  });

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = () => {
    if (!form.line.trim() || !form.area.trim() || !form.city.trim()) {
      setError("Add a street address, area and city.");
      return;
    }
    if (!/^\+?\d{7,15}$/.test(form.phone.replace(/[\s-]/g, ""))) {
      setError("Add a valid phone number so the rider can reach you.");
      return;
    }
    setError(null);
    onAdd({
      label: form.label.trim() || "Address",
      line: form.line.trim(),
      area: form.area.trim(),
      city: form.city.trim(),
      phone: form.phone.trim(),
      notes: form.notes.trim() || undefined,
      isDefault: addresses.length === 0,
    });
    setForm({ label: "Home", line: "", area: "", city: "Kathmandu", phone: "", notes: "" });
    setAdding(false);
  };

  return (
    <div className="space-y-2">
      {addresses.map((address) => {
        const selected = address.id === selectedId;
        return (
          <div
            key={address.id}
            className={cn(
              "flex items-start gap-2 rounded-xl border p-3 transition-colors",
              selected ? "border-brand-500 bg-brand-50/60" : "border-ink-200 bg-white hover:border-brand-300",
            )}
          >
            <button type="button" onClick={() => onSelect(address.id)} className="flex min-w-0 flex-1 items-start gap-2.5 text-left">
              <span
                className={cn(
                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  selected ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600",
                )}
              >
                <AddressIcon label={address.label} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-sm font-semibold text-ink-900">{address.label}</span>
                  {address.isDefault && (
                    <span className="rounded-full bg-ink-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Default</span>
                  )}
                  {selected && <Check className="h-3.5 w-3.5 text-brand-700" aria-label="Selected" />}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-ink-600">
                  {address.line}, {address.area}, {address.city}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-500">
                  <Phone className="h-3 w-3" /> {address.phone}
                </span>
              </span>
            </button>
            <div className="flex shrink-0 flex-col gap-1">
              {!address.isDefault && (
                <button
                  type="button"
                  onClick={() => onSetDefault(address.id)}
                  className="rounded-md p-1 text-ink-400 hover:bg-white hover:text-brand-700"
                  title="Make default address"
                  aria-label={`Make ${address.label} the default address`}
                >
                  <Star className="h-3.5 w-3.5" />
                </button>
              )}
              {addresses.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDelete(address.id)}
                  className="rounded-md p-1 text-ink-400 hover:bg-white hover:text-danger"
                  title="Remove address"
                  aria-label={`Remove ${address.label} address`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {adding ? (
        <div className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/60 p-3">
          <div className="grid grid-cols-2 gap-2">
            <Input value={form.label} onChange={update("label")} placeholder="Label (Home)" aria-label="Address label" />
            <Input value={form.city} onChange={update("city")} placeholder="City" aria-label="City" />
          </div>
          <Input value={form.line} onChange={update("line")} placeholder="Street, house / building" aria-label="Street address" />
          <div className="grid grid-cols-2 gap-2">
            <Input value={form.area} onChange={update("area")} placeholder="Area / tole" aria-label="Area" />
            <Input value={form.phone} onChange={update("phone")} placeholder="+977 98…" inputMode="tel" aria-label="Contact phone" />
          </div>
          <Input value={form.notes} onChange={update("notes")} placeholder="Landmark or rider note (optional)" aria-label="Delivery note" />
          {error && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setError(null);
              }}
              className="rounded-lg border border-ink-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink-600 hover:bg-ink-50"
            >
              Cancel
            </button>
            <button type="button" onClick={save} className="rounded-lg bg-brand-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-900">
              Save address
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-ink-300 px-3 py-2.5 text-xs font-semibold text-ink-600 transition-colors hover:border-brand-400 hover:text-brand-700"
        >
          <Plus className="h-3.5 w-3.5" /> Add a new address
        </button>
      )}
    </div>
  );
}
