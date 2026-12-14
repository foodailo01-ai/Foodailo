import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNepaliRupees(value: number, options?: { compact?: boolean }) {
  const n = Math.round(value).toLocaleString("en-IN");
  if (options?.compact) {
    if (Math.abs(value) >= 1_00_00_000) {
      return `Rs. ${(value / 1_00_00_000).toFixed(1)} Cr`;
    }
    if (Math.abs(value) >= 1_00_000) {
      return `Rs. ${(value / 1_00_000).toFixed(1)} L`;
    }
    if (Math.abs(value) >= 1_000) {
      return `Rs. ${(value / 1_000).toFixed(1)}k`;
    }
  }
  return `Rs. ${n}`;
}

export function formatNumber(value: number) {
  return Math.round(value).toLocaleString("en-IN");
}

export function formatPercent(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function timeAgo(iso: string) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function orderSummarise(lines: number) {
  return lines;
}

export function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}

export function avg(values: number[]) {
  if (!values.length) return 0;
  return sum(values) / values.length;
}

export function percentChange(current: number, previous: number) {
  if (!previous) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Bundle price for a combo: discount applied to the sum of its parts, rounded to the nearest Rs. 5. */
export function comboBundlePrice(original: number, discountPct: number) {
  const pct = clamp(Number(discountPct) || 0, 0, 100);
  return Math.round((original * (1 - pct / 100)) / 5) * 5;
}