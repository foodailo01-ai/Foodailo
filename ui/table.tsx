import * as React from "react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T) => React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
  hideBelow?: "sm" | "md" | "lg" | "xl";
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading,
  empty,
  onRowClick,
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  empty?: React.ReactNode;
  onRowClick?: (row: T) => void;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-ink-100" />
        ))}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-ink-200 bg-ink-50/40 px-4 py-10 text-center text-sm text-ink-500">
        {empty ?? "Nothing here yet."}
      </div>
    );
  }

  const hideMap: Record<string, string> = { sm: "max-sm:hidden", md: "max-md:hidden", lg: "max-lg:hidden", xl: "max-xl:hidden" };

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[540px] text-left text-sm">
        <thead>
          <tr className="border-b border-ink-100 text-xs uppercase tracking-wider text-ink-400">
            {columns.map((c) => (
              <th key={c.key} className={cn("px-4 py-3 font-semibold", c.align === "right" && "text-right", c.align === "center" && "text-center", c.hideBelow && hideMap[c.hideBelow])}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn("border-b border-ink-50 transition-colors last:border-0 hover:bg-cream", onRowClick && "cursor-pointer")}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn("px-4 py-3 align-middle", c.align === "right" && "text-right", c.align === "center" && "text-center", c.hideBelow && hideMap[c.hideBelow])}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between">
      <p className="text-xs text-ink-400">
        Page {page} of {pages}
      </p>
      <div className="flex items-center gap-2">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium disabled:opacity-40">
          Previous
        </button>
        <button disabled={page >= pages} onClick={() => onChange(page + 1)} className="rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium disabled:opacity-40">
          Next
        </button>
      </div>
    </div>
  );
}

export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: React.ReactNode; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="no-scrollbar overflow-x-auto border-b border-ink-100">
      <div className="flex gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={cn(
              "flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors",
              value === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-800",
            )}
          >
            {t.label}
            {typeof t.count === "number" ? (
              <span className={cn("rounded-full px-1.5 py-0.5 text-[11px] font-bold", value === t.id ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-500")}>{t.count}</span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}