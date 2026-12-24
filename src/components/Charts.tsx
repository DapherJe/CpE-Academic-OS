import React from 'react';
import { fmtNum } from '../lib/academicEngine';

export function ProgressRing({
  percent,
  size = 128,
  stroke = 11,
  label,
  sublabel,
  color = 'var(--pine)',
  trackColor = 'var(--surface-muted)',
  textColor = 'var(--ink)',
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label: string;
  sublabel?: string;
  color?: string;
  trackColor?: string;
  textColor?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="ring-animate"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-xl font-bold leading-none tabular-nums" style={{ color: textColor }}>
          {label}
        </span>
        {sublabel && (
          <span className="mt-1 text-[11px] font-medium" style={{ color: textColor, opacity: 0.78 }}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

export function GwaTrendChart({
  data,
}: {
  data: Array<{ label: string; gwa: number | null; cumGwa: number | null }>;
}) {
  const points = data.filter((d) => d.gwa != null);
  if (points.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-[var(--line)] text-sm text-[var(--mute)]">
        Record grades in at least one semester to see your GWA trend.
      </div>
    );
  }
  const w = 520;
  const h = 190;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const minG = 1.0;
  const maxG = Math.max(2.5, ...points.flatMap((p) => [p.gwa ?? 1, p.cumGwa ?? 1])) + 0.1;
  const xAt = (i: number) =>
    points.length === 1 ? (padL + (w - padR)) / 2 : padL + (i / (points.length - 1)) * (w - padL - padR);
  // 1.0 at top (best), larger values downward
  const yAt = (g: number) => padT + ((g - minG) / (maxG - minG)) * (h - padT - padB);

  const termPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.gwa as number).toFixed(1)}`).join(' ');
  const cumPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt((p.cumGwa ?? p.gwa) as number).toFixed(1)}`)
    .join(' ');

  const ticks = [1.0, 1.2, 1.4, 1.6, 2.0, 2.5, 3.0].filter((t) => t <= maxG + 0.05);

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[320px]" role="img" aria-label="Semester and cumulative GWA trend chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={yAt(t)} y2={yAt(t)} stroke="var(--line)" strokeDasharray="3 3" strokeWidth="1" />
            <text x={padL - 6} y={yAt(t) + 3} textAnchor="end" fontSize="10" fill="var(--mute)" fontFamily="JetBrains Mono, monospace">
              {t.toFixed(1)}
            </text>
          </g>
        ))}
        <path d={cumPath} fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeDasharray="5 3" strokeLinecap="round" />
        <path d={termPath} fill="none" stroke="var(--pine)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={p.label}>
            <circle cx={xAt(i)} cy={yAt(p.gwa as number)} r="4.5" fill="var(--pine)" stroke="var(--surface)" strokeWidth="2">
              <title>{`${p.label}: Sem GWA ${fmtNum(p.gwa)} · Cum ${fmtNum(p.cumGwa)}`}</title>
            </circle>
            <text x={xAt(i)} y={h - 10} textAnchor="middle" fontSize="10" fill="var(--mute)">
              {p.label.replace('Sem ', 'S')}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--mute)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--pine)]" /> Semester GWA
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-[var(--gold)]" /> Cumulative GWA
        </span>
        <span className="ml-auto italic">Lower is better (1.0 highest)</span>
      </div>
    </div>
  );
}

export function HorizontalGwaBars({
  items,
}: {
  items: Array<{ label: string; gwa: number; units: number; count: number }>;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-[var(--mute)]">No graded courses match the current filter.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => {
        // Better grades (1.0) fill more of the bar
        const pct = Math.max(12, Math.min(100, ((3.5 - Math.min(item.gwa, 3.3)) / 2.5) * 100));
        const barColor =
          item.gwa <= 1.6 ? 'var(--pine)' : item.gwa <= 2.2 ? 'var(--ok)' : item.gwa <= 2.75 ? 'var(--gold)' : 'var(--bad)';
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink)]">{item.label}</span>
              <span className="font-mono text-[var(--mute)] tabular-nums">
                <strong className="text-[var(--ink)]">{item.gwa.toFixed(3)}</strong> · {item.units}u ({item.count})
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: barColor }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SimpleBarChart({
  data,
  unitSuffix = '',
  barColor = 'var(--pine)',
  emptyText = 'No entries recorded yet.',
}: {
  data: Array<{ label: string; value: number; secondaryValue?: number; tooltip?: string }>;
  unitSuffix?: string;
  barColor?: string;
  emptyText?: string;
}) {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.value, d.secondaryValue || 0]));
  if (data.every((d) => d.value === 0 && !d.secondaryValue)) {
    return (
      <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[var(--line)] text-sm text-[var(--mute)]">
        {emptyText}
      </div>
    );
  }
  return (
    <div className="flex h-44 items-end gap-1.5 pt-4">
      {data.map((d) => {
        const pct = Math.max(d.value > 0 ? 6 : 0, (d.value / maxVal) * 100);
        const secPct = d.secondaryValue ? Math.max(4, (d.secondaryValue / maxVal) * 100) : 0;
        return (
          <div key={d.label} className="flex flex-1 flex-col items-center gap-1" title={d.tooltip || `${d.label}: ${d.value}${unitSuffix}`}>
            <div className="relative flex h-32 w-full items-end justify-center gap-0.5">
              {secPct > 0 && (
                <div
                  className="w-1/2 max-w-[14px] rounded-t-sm bg-[var(--surface-muted)] border border-[var(--line)]"
                  style={{ height: `${secPct}%` }}
                />
              )}
              <div
                className={`${secPct > 0 ? 'w-1/2 max-w-[14px]' : 'w-full max-w-[26px]'} rounded-t-md transition-all`}
                style={{ height: `${pct}%`, backgroundColor: barColor }}
              />
            </div>
            <span className="max-w-full truncate text-[10px] text-[var(--mute)]">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}
