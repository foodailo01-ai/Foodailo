import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Star, StarHalf } from "lucide-react";

export interface BadgeProps {
  children: React.ReactNode;
  tone?: "brand" | "neutral" | "success" | "warning" | "danger" | "info" | "dark";
  outline?: boolean;
  className?: string;
}

const tones: Record<NonNullable<BadgeProps["tone"]>, string> = {
  brand: "bg-brand-50 text-brand-900 border-brand-200",
  neutral: "bg-ink-100 text-ink-700 border-ink-200",
  success: "bg-green-50 text-green-800 border-green-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  info: "bg-sky-50 text-sky-800 border-sky-200",
  dark: "bg-ink-900 text-white border-ink-900",
};

export function Badge({ children, tone = "neutral", outline = false, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        outline && "bg-transparent",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-ink-100", className)} />;
}

export function Avatar({ name, color, size = "md", className }: { name: string; color?: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-lg" };
  return (
    <span
      title={name}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", sizes[size], className)}
      style={{ backgroundColor: color ?? "#FF6B00" }}
    >
      {initials || "?"}
    </span>
  );
}

export function Progress({ value, className, barClassName }: { value: number; className?: string; barClassName?: string }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-ink-100", className)}>
      <div className={cn("h-full rounded-full bg-brand-600 transition-all", barClassName)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function RatingStars({ value, className }: { value: number; className?: string }) {
  const stars = Array.from({ length: 5 });
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      {stars.map((_, i) => {
        const filled = value >= i + 0.75;
        const half = value >= i + 0.25 && !filled;
        return (
          <span key={i} className="relative">
            <Star className="h-4 w-4 text-ink-200" fill="currentColor" strokeWidth={0} />
            {filled && <Star className="absolute inset-0 h-4 w-4 text-brand-500" fill="currentColor" strokeWidth={0} />}
            {half && <StarHalf className="absolute inset-0 h-4 w-4 text-brand-500" fill="currentColor" />}
          </span>
        );
      })}
    </span>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-ink-200 bg-ink-50/50 px-6 py-14 text-center">
      {icon && <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-brand-600 shadow-card">{icon}</div>}
      <div>
        <p className="font-semibold text-ink-900">{title}</p>
        {description && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Linkify({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("font-medium text-brand-700 hover:text-brand-600 hover:underline", className)}>
      {children}
    </Link>
  );
}