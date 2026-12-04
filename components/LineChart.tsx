import type { PricePoint } from "@/lib/data";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Median and lowest price per GPU-hour over time. Plain SVG, no chart library.
export function LineChart({ points, target, height = 260, compact = false }: { points: PricePoint[]; target?: number | null; height?: number; compact?: boolean }) {
  const W = 760, H = height, L = 52, R = 16, T = 16, B = 30;
  const vals = points.flatMap((p) => [p.median, p.low]).concat(target ? [target] : []);
  const lo = Math.min(...vals) * 0.95, hi = Math.max(...vals) * 1.03;
  const x = (i: number) => L + (i / (points.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const path = (k: "median" | "low") => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join("");
  const ticks = Array.from({ length: 4 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 4);
  const monthStarts = points.map((p, i) => ({ p, i })).filter(({ p }) => p.date.endsWith("-01"));
  const last = points[points.length - 1];

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Price per GPU-hour over ${points.length} days. Latest median $${last.median.toFixed(2)}.`}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#cbd1c8" strokeDasharray="2 4" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="#56636b">${v.toFixed(2)}</text>
          </g>
        ))}
        {!compact &&
          monthStarts.map(({ p, i }) => (
            <text key={p.date} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="#56636b">
              {MONTHS[Number(p.date.slice(5, 7)) - 1]} 1
            </text>
          ))}
        {target ? (
          <g>
            <line x1={L} x2={W - R} y1={y(target)} y2={y(target)} stroke="#e8a33d" strokeWidth="2" strokeDasharray="6 4" />
            <text x={W - R} y={y(target) - 6} textAnchor="end" fontSize="12" fontWeight="600" fill="#18222b">Your target ${target.toFixed(2)}</text>
          </g>
        ) : null}
        <path d={path("low")} fill="none" stroke="#8fb3a1" strokeWidth="2" />
        <path d={path("median")} fill="none" stroke="#2340a8" strokeWidth="2.5" />
        <circle cx={x(points.length - 1)} cy={y(last.median)} r="4" fill="#2340a8" />
      </svg>
      {!compact && (
        <p className="small muted" style={{ display: "flex", gap: 20, marginTop: 6 }}>
          <span><svg width="18" height="8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" stroke="#2340a8" strokeWidth="2.5" /></svg> Median price</span>
          <span><svg width="18" height="8" aria-hidden="true"><line x1="0" x2="18" y1="4" y2="4" stroke="#8fb3a1" strokeWidth="2" /></svg> Lowest offer</span>
        </p>
      )}
    </div>
  );
}
