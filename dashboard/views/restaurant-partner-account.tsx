"use client";

import * as React from "react";
import { apiFetch } from "@/lib/api/client";
import { Card, CardContent, CardHeader, CardTitle, KpiRow } from "@/components/ui/card";
import { Badge, Skeleton } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { Handshake, KeyRound, Store, MapPin, Building2, Percent, BadgeCheck } from "lucide-react";

interface PartnerData {
  account: {
    id: string;
    accountNo: string;
    restaurantId: string;
    restaurantName: string;
    ownerName: string;
    phone: string;
    email: string | null;
    branchId: string;
    branchName: string;
    address: string;
    partnerStatus: "ONBOARDING" | "ACTIVE" | "SUSPENDED";
    verified: boolean;
    planId: string;
    planName: string;
    commissionPct: number;
    joinedAt: string;
    initialLogin: { loginKey: string; identifier: string; password: string; note: string };
  };
  plan: { id: string; name: string; priceMonthly: number } | null;
  subscription: { id: string; status: string; startedAt: string; renewsAt: string } | null;
  restaurant: { id: string; name: string; status: string } | null;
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
    return () => {
      alive = false;
    };
  }, [path, key]);
  return { data, loading };
}

const STATUS_TONE: Record<string, "warning" | "success" | "danger"> = {
  ONBOARDING: "warning",
  ACTIVE: "success",
  SUSPENDED: "danger",
};

export function PartnerAccountSection({ rid }: { rid: string }) {
  const { data, loading } = useFetch<PartnerData>(`restaurant/partner-account?restaurantId=${rid}`, `partner-${rid}`);
  const acc = data?.account;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!acc) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Handshake className="h-4 w-4 text-brand-600" /> Partner Account
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-ink-500">No partner account has been opened for this restaurant yet. Once Foodailo approves this restaurant{"'"}s application, the owner receives their initial login here.</p>
        </CardContent>
      </Card>
    );
  }

  const statusTone = STATUS_TONE[acc.partnerStatus] ?? "warning";
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "Restaurant ID", value: <code className="rounded bg-ink-50 px-1.5 py-0.5 text-xs font-semibold text-ink-700">{acc.restaurantId}</code> },
    { label: "Restaurant name", value: acc.restaurantName },
    { label: "Owner / Admin", value: acc.ownerName },
    { label: "Phone", value: acc.phone },
    { label: "Email", value: acc.email ?? "—" },
    { label: "Branch", value: `${acc.branchName} · ${acc.branchId}` },
    { label: "Address", value: acc.address },
    { label: "Foodailo partner status", value: <Badge tone={statusTone}>{acc.partnerStatus}</Badge> },
    {
      label: "Subscription / Commission plan",
      value: (
        <span className="inline-flex items-center gap-2">
          <Badge tone="brand">{acc.planName}</Badge>
          {data?.subscription && (
            <span className="text-xs text-ink-400">
              {data.subscription.status} · renews {formatDate(data.subscription.renewsAt)}
            </span>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <KpiRow
        stats={[
          { label: "Account", value: acc.accountNo, icon: <Handshake className="h-4 w-4" /> },
          { label: "Partner status", value: acc.partnerStatus, icon: <BadgeCheck className="h-4 w-4" /> },
          { label: "Plan", value: acc.planName, icon: <Store className="h-4 w-4" /> },
          { label: "Commission", value: `${acc.commissionPct}%`, icon: <Percent className="h-4 w-4" /> },
        ]}
      />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Handshake className="h-4 w-4 text-brand-600" /> Restaurant Partner Account
            </span>
            <span className="flex items-center gap-2">
              {acc.verified && (
                <Badge tone="success">
                  <BadgeCheck className="mr-1 h-3 w-3" /> Verified
                </Badge>
              )}
              <Badge tone={statusTone}>{acc.partnerStatus}</Badge>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {rows.map((r) => (
              <div key={r.label} className="flex flex-col gap-0.5 border-b border-ink-100 pb-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">{r.label}</span>
                <span className="text-sm text-ink-800">{r.value}</span>
              </div>
            ))}
          </div>
          {data?.subscription && (
            <p className="mt-3 text-xs text-ink-400">
              Partner since {formatDate(acc.joinedAt)} · subscription {data.subscription.status} · started {formatDate(data.subscription.startedAt)}, renews {formatDate(data.subscription.renewsAt)}
            </p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-600" /> Initial owner login
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed border-brand-300 bg-brand-50/60 p-3">
            <p className="text-xs text-ink-500">{acc.initialLogin.note}</p>
            <dl className="mt-2 grid gap-2 sm:grid-cols-3">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Role</dt>
                <dd className="text-sm font-semibold text-ink-800">{acc.initialLogin.loginKey.replace(/_/g, " ")}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Identifier</dt>
                <dd className="text-sm font-semibold text-ink-800">{acc.initialLogin.identifier}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">Password</dt>
                <dd className="text-sm font-semibold text-ink-800">{acc.initialLogin.password}</dd>
              </div>
            </dl>
            <div className="mt-3 flex items-center gap-2">
              <Button size="sm" href="/login">
                Go to login
              </Button>
              <span className="flex items-center gap-1 text-xs text-ink-400">
                <Building2 className="h-3.5 w-3.5" /> {acc.branchName}
              </span>
              <span className="flex items-center gap-1 text-xs text-ink-400">
                <MapPin className="h-3.5 w-3.5" /> {acc.address}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}