"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { readClientSession } from "@/lib/api/client";
import { AdminDashboard } from "@/components/dashboard/views/admin";
import { RestaurantDashboard } from "@/components/dashboard/views/restaurant";
import { RiderDashboard } from "@/components/dashboard/views/rider";
import { CustomerDashboard } from "@/components/dashboard/views/customer";
import { CorporateDashboard } from "@/components/dashboard/views/corporate";
import { Button } from "@/components/ui/button";
import type { Role } from "@/lib/types";

export function RoleDashboard({ roleParam }: { roleParam: string }) {
  const router = useRouter();
  const [user, setUser] = React.useState<ReturnType<typeof readClientSession>>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setUser(readClientSession());
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      const t = setTimeout(() => router.push("/login"), 900);
      return () => clearTimeout(t);
    }
  }, [user, hydrated, router]);

  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();

  const effectiveRole: Role | null = user?.role ?? (normalizeRole(roleParam) as Role | null);

  if (!effectiveRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <div className="max-w-sm rounded-3xl border border-ink-100 bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink-900">Demo session required</h1>
          <p className="mt-2 text-sm text-ink-500">
            Pick the <strong>{roleParam.replace(/-/g, " ")}</strong> demo role to explore its dashboard.
          </p>
          <Button className="mt-5" href="/login">Go to login</Button>
        </div>
      </div>
    );
  }

  switch (effectiveRole) {
    case "FOODAILO_ADMIN":
    case "SUPER_ADMIN":
      return <AdminDashboard role={effectiveRole} />;
    case "RESTAURANT_OWNER":
    case "RESTAURANT_MANAGER":
    case "RESTAURANT_STAFF":
      return <RestaurantDashboard role={effectiveRole} params={params} />;
    case "RIDER":
      return <RiderDashboard role={effectiveRole} params={params} />;
    case "CUSTOMER":
      return <CustomerDashboard role={effectiveRole} params={params} />;
    case "CORPORATE_ADMIN":
    case "CORPORATE_EMPLOYEE":
      return <CorporateDashboard role={effectiveRole} params={params} />;
    default:
      return null;
  }
}

function normalizeRole(role: string): Role | null {
  const map: Record<string, Role> = {
    customer: "CUSTOMER",
    restaurant: "RESTAURANT_OWNER",
    rider: "RIDER",
    corporate: "CORPORATE_ADMIN",
    admin: "FOODAILO_ADMIN",
    superadmin: "SUPER_ADMIN",
  };
  return map[role.toLowerCase()] ?? null;
}