import { useState } from 'react';

/**
 * Single-series daily bar chart, inline SVG (one axis, no legend: the title names the series).
 * Mark color #A66F0A = brand deep gold, validated with the dataviz validator (lightness band,
 * chroma floor, >= 3:1 against the white surface). Text stays in text tokens, never the mark color.
 */
const MARK = '#A66F0A';
const W = 640;
const H = 180;
const PAD = { top: 12, right: 8, bottom: 22, left: 8 };

export interface DailyPoint {
  date: string;
  value: number;
}

const dayLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export function DailyBarChart({
  title,
  points,
  format,
}: {
  title: string;
  points: DailyPoint[];
  format: (n: number) => string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.value));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(points.length, 1);
  const gap = Math.min(2, slot * 0.3); // 2px surface gap between adjacent bars
  const barW = Math.max(1, slot - gap);
  const radius = Math.min(4, barW / 2);
  const total = points.reduce((s, p) => s + p.value, 0);
  const active = hover !== null ? points[hover] : null;

  return (
    <figure className="rounded-xl border border-line bg-surface p-4">
      <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-ink">{title}</span>
        <span className="text-xs text-ink-secondary">
          {active ? `${dayLabel(active.date)} : ${format(active.value)}` : `Total : ${format(total)}`}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-44 w-full"
        role="img"
        aria-label={`${title}, ${points.length} jours, total ${format(total)}`}
        onMouseLeave={() => setHover(null)}
      >
        {/* Recessive grid: max and half lines */}
        {[0.5, 1].map((f) => (
          <line key={f} x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH * (1 - f)} y2={PAD.top + plotH * (1 - f)} stroke="currentColor" className="text-line" strokeWidth={1} />
        ))}
        <text x={PAD.left} y={PAD.top - 2} className="fill-ink-muted text-[10px]">{format(max)}</text>

        {points.map((p, i) => {
          const h = p.value > 0 ? Math.max(2, (p.value / max) * plotH) : 0;
          const x = PAD.left + i * slot + gap / 2;
          const y = PAD.top + plotH - h;
          return (
            <g key={p.date} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${dayLabel(p.date)} : ${format(p.value)}`}>
              {/* Hit target taller and wider than the mark */}
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={plotH} fill="transparent" />
              {h > 0 ? (
                <path
                  d={`M${x},${y + h} V${y + radius} Q${x},${y} ${x + radius},${y} H${x + barW - radius} Q${x + barW},${y} ${x + barW},${y + radius} V${y + h} Z`}
                  fill={MARK}
                  opacity={hover === null || hover === i ? 1 : 0.45}
                />
              ) : null}
            </g>
          );
        })}

        {/* Baseline */}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="currentColor" className="text-line-strong" strokeWidth={1} />
        {points.length ? (
          <>
            <text x={PAD.left} y={H - 6} className="fill-ink-muted text-[10px]">{dayLabel(points[0].date)}</text>
            <text x={W - PAD.right} y={H - 6} textAnchor="end" className="fill-ink-muted text-[10px]">{dayLabel(points[points.length - 1].date)}</text>
          </>
        ) : null}
      </svg>
    </figure>
  );
}
