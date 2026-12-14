"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { DataTable, type Column } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDate, timeAgo } from "@/lib/utils";
import { ShieldCheck, FileText, Clock3, AlertCircle, Plus, RefreshCw, Upload } from "lucide-react";

interface Doc {
  id: string;
  restaurantId: string;
  type: string;
  label: string;
  status: "PENDING" | "VERIFIED" | "REJECTED";
  number?: string;
  issuedAt?: string;
  expiresAt?: string;
}

interface ComplianceData {
  documents: Doc[];
  summary: {
    registered: boolean;
    total: number;
    verified: number;
    pending: number;
    rejected: number;
    expiringSoon: number;
  };
}

const TYPE_TONE: Record<string, "neutral" | "brand" | "success" | "warning" | "danger" | "info" | "dark"> = {
  PAN: "dark",
  LICENSE: "brand",
  BANK: "success",
  MUNICIPALITY: "info",
  INSURANCE: "warning",
  OTHER: "neutral",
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
    return () => { alive = false; };
  }, [path, key]);
  return { data, loading };
}

const inDays = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

export function ComplianceSection({ rid }: { rid: string }) {
  const { push } = useToast();
  const [reload, setReload] = React.useState(0);
  const [showUpload, setShowUpload] = React.useState(false);
  const { data, loading } = useFetch<ComplianceData>(`restaurant/compliance?restaurantId=${rid}`, `comp-${rid}-${reload}`);
  const docs = data?.documents ?? [];
  const s = data?.summary;

  const refresh = () => setReload((n) => n + 1);

  const renew = async (d: Doc) => {
    try {
      await apiFetch("restaurant/compliance/renew", { method: "POST", body: JSON.stringify({ documentId: d.id }) });
      push(`${d.label} renewal submitted for verification.`);
      refresh();
    } catch {
      push("Could not submit renewal.", "error");
    }
  };

  const cols: Column<any>[] = [
    { key: "type", header: "Type", cell: (d: any) => <Badge tone={TYPE_TONE[d.type] ?? "neutral"}>{d.type}</Badge> },
    { key: "label", header: "Document", cell: (d: any) => <span className="font-semibold text-ink-900">{d.label}</span> },
    { key: "number", header: "Number", cell: (d: any) => d.number ?? <span className="text-ink-300">—</span>, hideBelow: "md" },
    { key: "issued", header: "Issued", cell: (d: any) => d.issuedAt ? <span className="text-xs text-ink-500">{formatDate(d.issuedAt)}</span> : <span className="text-ink-300">—</span>, hideBelow: "lg" },
    {
      key: "expires", header: "Expires",
      cell: (d: any) => {
        if (!d.expiresAt) return <span className="text-ink-300">—</span>;
        const days = inDays(d.expiresAt);
        return days <= 30 ? <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600"><AlertCircle className="h-3 w-3" /> {days} days</span> : <span className="text-xs text-ink-500">{formatDate(d.expiresAt)}</span>;
      },
      hideBelow: "md",
    },
    { key: "status", header: "Status", cell: (d: any) => <Badge tone={d.status === "VERIFIED" ? "success" : d.status === "REJECTED" ? "danger" : "warning"}>{d.status}</Badge> },
    {
      key: "actions", header: "", align: "right",
      cell: (d: any) => (d.status === "VERIFIED" && d.expiresAt ? (
        <button onClick={() => renew(d)} className="inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs font-bold text-ink-600 hover:bg-ink-50">
          <RefreshCw className="h-3 w-3" /> Renew
        </button>
      ) : d.status === "PENDING" ? (
        <span className="text-[11px] text-ink-400">Awaiting admin review</span>
      ) : null),
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-ink-900">Compliance & licenses</h2>
          <p className="mt-0.5 text-xs text-ink-400">PAN, food license, bank and municipality records — keep your branch verified</p>
        </div>
        <button onClick={() => setShowUpload(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-ink-800">
          <Plus className="h-4 w-4" /> Upload document
        </button>
      </div>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <KpiRow stats={[
            { label: "Registration", value: s?.registered ? "Verified" : "Pending", hint: "platform listing status", icon: <ShieldCheck className="h-4 w-4" />, accent: true },
            { label: "Documents", value: String(s?.total ?? 0), hint: `${s?.verified ?? 0} verified`, icon: <FileText className="h-4 w-4" /> },
            { label: "Awaiting review", value: String(s?.pending ?? 0), hint: `${s?.rejected ?? 0} rejected`, icon: <Clock3 className="h-4 w-4" /> },
            { label: "Expiring soon", value: String(s?.expiringSoon ?? 0), hint: "within 30 days", icon: <AlertCircle className="h-4 w-4" /> },
          ]} />

          <Card className="mt-4">
            <CardHeader><CardTitle>Document registry</CardTitle><CardDescription>Renew expiring docs so your listing stays live</CardDescription></CardHeader>
            <CardContent className="p-0">
              <DataTable columns={cols} rows={docs} loading={loading} empty="No documents yet — upload your first record." />
            </CardContent>
          </Card>

          <p className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Verification is performed by the Foodailo Admin team. New uploads stay PENDING until reviewed.
          </p>
        </>
      )}

      <UploadDocModal open={showUpload} onClose={() => setShowUpload(false)} rid={rid} onSaved={() => { setShowUpload(false); refresh(); }} push={push} />
    </>
  );
}

function UploadDocModal({ open, onClose, rid, onSaved, push }: { open: boolean; onClose: () => void; rid: string; onSaved: () => void; push: (m: string, k?: "error") => void }) {
  const [form, setForm] = React.useState<{ type: string; label: string; number: string }>({ type: "PAN", label: "", number: "" });
  const [saving, setSaving] = React.useState(false);

  const save = () => {
    if (!form.label.trim()) return push("Document label is required.", "error");
    setSaving(true);
    apiFetch("restaurant/compliance/documents", {
      method: "POST",
      body: JSON.stringify({ restaurantId: rid, type: form.type, label: form.label.trim(), number: form.number.trim() || undefined }),
    })
      .then(() => { push("Document submitted for verification."); setForm({ type: "PAN", label: "", number: "" }); onSaved(); })
      .catch(() => push("Could not upload document (demo API).", "error"))
      .finally(() => setSaving(false));
  };

  return (
    <Modal open={open} onClose={onClose} title="Upload compliance document" size="sm"
      footer={
        <div className="flex w-full justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-50">Cancel</button>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50">
            <Upload className="h-4 w-4" /> {saving ? "Uploading…" : "Upload"}
          </button>
        </div>
      }>
      <div className="grid gap-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Type</label>
          <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value, label: e.target.value === "PAN" ? "PAN card" : e.target.value === "LICENSE" ? "Food business license" : e.target.value === "BANK" ? "Bank account detail" : e.target.value === "MUNICIPALITY" ? "Municipality registration" : e.target.value === "INSURANCE" ? "Business insurance" : "Other document" }))} className="h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm">
            {["PAN", "LICENSE", "BANK", "MUNICIPALITY", "INSURANCE", "OTHER"].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Label</label>
          <input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="e.g. Food business license" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-400">Document number</label>
          <input value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))} placeholder="e.g. FBL-LAL-2217" className="h-10 w-full rounded-xl border border-ink-200 px-3 text-sm" />
        </div>
      </div>
    </Modal>
  );
}