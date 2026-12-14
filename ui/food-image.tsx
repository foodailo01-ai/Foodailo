import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Generated food placeholder — premium gradient + pattern + emoji.
 * In production these are replaced by real photography from Supabase/S3 storage.
 */
export function FoodImage({
  hue,
  emoji,
  label,
  className,
  ratio = "aspect-[4/3]",
}: {
  hue?: string;
  emoji?: string;
  label?: string;
  className?: string;
  ratio?: string;
}) {
  const gid = useId().replace(/:/g, "");
  const h = hue ?? "#FF6B00";
  const e = emoji ?? "🍽️";

  return (
    <div className={cn("relative w-full overflow-hidden", ratio, className)} role="img" aria-label={label ?? "Food photo placeholder"}>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id={`f_${gid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={h} stopOpacity="0.92" />
            <stop offset="55%" stopColor={h} stopOpacity="0.72" />
            <stop offset="100%" stopColor="#111827" stopOpacity="0.88" />
          </linearGradient>
          <radialGradient id={`r_${gid}`} cx="50%" cy="34%" r="42%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill={`url(#f_${gid})`} />
        <circle cx="200" cy="96" r="126" fill={`url(#r_${gid})`} />
        <g opacity="0.16" stroke="#ffffff" strokeWidth="1.4">
          <circle cx="200" cy="150" r="70" fill="none" />
          <circle cx="200" cy="150" r="46" fill="none" strokeDasharray="4 6" />
          <circle cx="200" cy="150" r="22" fill="none" strokeDasharray="2 5" />
        </g>
        <text x="200" y="178" textAnchor="middle" style={{ fontSize: 72 }}>
          {e}
        </text>
      </svg>
      {label && (
        <span className="absolute bottom-3 left-3 rounded-full bg-ink-900/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">{label}</span>
      )}
    </div>
  );
}