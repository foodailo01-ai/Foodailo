import * as React from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card-base", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("flex items-start justify-between gap-3 border-b border-ink-100 px-5 py-4", className)}>{children}</div>;
}

export function CardTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return <h3 className={cn("font-display text-base font-semibold text-ink-900", className)}>{children}</h3>;
}

export function CardDescription({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn("text-xs text-ink-500", className)}>{children}</p>;
}

export function CardContent({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("px-5 py-4", className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("border-t border-ink-100 px-5 py-3", className)}>{children}</div>;
}

export interface StatProps {
  label: string;
  value: React.ReactNode;
  change?: number;
  hint?: string;
  icon?: React.ReactNode;
  loading?: boolean;
  accent?: boolean;
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-ink-100", className)} />;
}

export function Stat({ label, value, change, hint, icon, loading, accent }: StatProps) {
  const trending = typeof change === "number" ? change >= 0 : null;
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-ink-500">{label}</p>
        {icon ? (
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", accent ? "bg-brand-50 text-brand-600" : "bg-ink-50 text-ink-500")}>{icon}</span>
        ) : null}
      </div>
      {loading ? (
        <SkeletonBlock className="mt-3 h-8 w-28" />
      ) : (
        <p className={cn("mt-2 font-display text-2xl font-bold tracking-tight", accent ? "text-brand-600" : "text-ink-900")}>{value}</p>
      )}
      <div className="mt-2 flex items-center gap-2 text-xs">
        {typeof change === "number" && !loading ? (
          <span className={cn("inline-flex items-center gap-0.5 font-semibold", trending ? "text-success" : "text-danger")}>
            {trending ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
            {Math.abs(change)}%
          </span>
        ) : null}
        {hint && <span className="text-ink-400">{hint}</span>}
      </div>
    </Card>
  );
}

export function KpiRow({ stats }: { stats: StatProps[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s) => (
        <Stat key={s.label} {...s} />
      ))}
    </div>
  );
}