import { useId } from "react";
import type { SeriesPoint, DataPoint } from "@/lib/types";

interface AreaChartProps {
  data: SeriesPoint[];
  height?: number;
  color?: string;
  valuePrefix?: string;
  loading?: boolean;
}

function LoadingChart({ height }: { height: number }) {
  return <div className="animate-pulse rounded-xl bg-ink-100/80" style={{ height }} aria-label="Loading chart" role="status" />;
}

export function AreaChart({ data, height = 200, color = "#FF6B00", valuePrefix = "", loading = false }: AreaChartProps) {
  const gid = useId().replace(/:/g, "");
  if (loading) return <LoadingChart height={height} />;
  if (!data.length) return <EmptyChart height={height} />;
  const w = 600;
  const h = height;
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = Math.min(...data.map((d) => d.value), 0);
  const range = max - min || 1;
  const pad = 8;
  const pts = data.map((d, i) => {
    const x = pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (d.value - min) / range) * (h - pad * 2);
    return { x, y };
  });
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${h - pad} L${pts[0].x.toFixed(1)},${h - pad} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`g_${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#g_${gid})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {pts.length <= 14 &&
        pts.map((p, i) => {
          if (i % Math.ceil(pts.length / 7) !== 0 && i !== pts.length - 1) return null;
          return (
            <text key={i} x={p.x} y={h - 3} textAnchor="middle" className="fill-ink-400" style={{ fontSize: 9 }}>
              {data[i].label}
            </text>
          );
        })}
      <text x={w - 4} y={pad} textAnchor="end" className="fill-ink-400" style={{ fontSize: 10 }}>
        {valuePrefix}
        {Math.round(max)}
      </text>
    </svg>
  );
}

export function BarChart({ data, height = 220, color = "#FF6B00", loading = false }: { data: DataPoint[]; height?: number; color?: string; loading?: boolean }) {
  if (loading) return <LoadingChart height={height} />;
  if (!data.length) return <EmptyChart height={height} />;
  const max = Math.max(...data.map((d) => d.value), 1);
  const filtered = data.filter((d) => d.value > 0);
  if (filtered.length === 0) return <EmptyChart height={height} />;
  const show = filtered.length > 12 ? filtered : data;
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {show.map((d) => (
        <div key={d.label} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${d.value}`}>
          <span className="text-[10px] font-medium text-ink-500 opacity-0 transition group-hover:opacity-100">{d.value}</span>
          <div className="w-full rounded-t-md bg-gradient-to-t from-brand-600/90 to-brand-400 transition-all group-hover:opacity-80" style={{ height: `${Math.max(2, (d.value / max) * (height - 34))}%` }} />
          <span className="whitespace-nowrap text-[9px] text-ink-400">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export function DonutChart({ data, size = 160, thickness = 18, loading = false }: { data: DataPoint[]; size?: number; thickness?: number; loading?: boolean }) {
  if (loading) return <LoadingChart height={size} />;
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return <EmptyChart height={size} />;
  const palette = ["#FF6B00", "#FF8A00", "#8B5CF6", "#16A34A", "#F59E0B", "#0B7285", "#EC4899"];
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F3F4F6" strokeWidth={thickness} />
        {data.map((d, i) => {
          const frac = d.value / total;
          const dash = frac * c;
          const el = (
            <circle
              key={d.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={palette[i % palette.length]}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold text-ink-900">{Math.round(total)}</span>
        <span className="text-xs text-ink-400">total</span>
      </div>
    </div>
  );
}

export function Legend({ data }: { data: DataPoint[] }) {
  const palette = ["#FF6B00", "#FF8A00", "#8B5CF6", "#16A34A", "#F59E0B", "#0B7285", "#EC4899"];
  return (
    <ul className="mt-4 grid grid-cols-1 gap-1.5">
      {data.map((d, i) => (
        <li key={d.label} className="flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-2 text-ink-600">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: palette[i % palette.length] }} />
            {d.label}
          </span>
          <span className="font-semibold text-ink-900">{d.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function Sparkline({ data, width = 96, height = 32, color = "#FF6B00" }: { data: number[]; width?: number; height?: number; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - 3 - ((v - min) / range) * (height - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function EmptyChart({ height }: { height: number }) {
  return <div className="flex items-center justify-center text-sm text-ink-400" style={{ height }}>No data yet</div>;
}