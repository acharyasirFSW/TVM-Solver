import React, { useMemo, useState } from 'react';
import { ScheduleRow, formatCurrencyOrNumber } from '../utils/tvmSolver';

interface BalanceChartProps {
  rows: ScheduleRow[];
  initialBalance: number;
}

interface ChartPoint {
  period: number;
  balance: number;
  cumulativeInterest: number;
}

export const BalanceChart: React.FC<BalanceChartProps> = ({ rows, initialBalance }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points: ChartPoint[] = useMemo(() => {
    if (rows.length === 0) return [];
    const all: ChartPoint[] = [
      { period: 0, balance: Math.abs(initialBalance), cumulativeInterest: 0 },
      ...rows.map((r) => ({
        period: r.period,
        balance: Math.abs(r.endingBalance),
        cumulativeInterest: Math.abs(r.cumulativeInterest),
      })),
    ];

    // Downsample smoothly if many periods so SVG stays fast & crisp
    if (all.length <= 120) return all;
    const step = (all.length - 1) / 119;
    const sampled: ChartPoint[] = [];
    for (let i = 0; i < 119; i++) {
      sampled.push(all[Math.round(i * step)]);
    }
    sampled.push(all[all.length - 1]);
    return sampled;
  }, [rows, initialBalance]);

  if (points.length === 0) {
    return (
      <div className="h-56 flex flex-col items-center justify-center text-center px-6 bg-slate-50/70 border border-dashed border-slate-200 rounded-lg">
        <p className="text-sm font-medium text-slate-700">No timeline plotted yet</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Enter values with N &gt; 0 or select a planning scenario above to inspect the balance and
          cumulative interest trajectory.
        </p>
      </div>
    );
  }

  const width = 680;
  const height = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 64 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.balance, p.cumulativeInterest))
  );
  const maxPeriod = Math.max(1, points[points.length - 1].period);

  const xScale = (period: number) => pad.left + (period / maxPeriod) * innerW;
  const yScale = (val: number) => pad.top + innerH - (val / maxVal) * innerH;

  const balancePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xScale(p.period).toFixed(1)} ${yScale(p.balance).toFixed(1)}`)
    .join(' ');

  const balanceArea = `${balancePath} L ${xScale(points[points.length - 1].period).toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${xScale(0).toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`;

  const interestPath = points
    .map(
      (p, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xScale(p.period).toFixed(1)} ${yScale(p.cumulativeInterest).toFixed(1)}`
    )
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxVal * t);
  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1];

  const formatCompact = (v: number) => {
    if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
    return `$${v.toFixed(0)}`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-blue-600 inline-block" aria-hidden="true" />
            Balance Magnitude
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
            Cumulative Interest
          </span>
        </div>
        <div className="font-mono tabular-nums text-slate-700">
          Period {activePoint.period}: <strong className="text-slate-900">{formatCurrencyOrNumber(activePoint.balance)}</strong>
          <span className="text-slate-400 mx-1.5">·</span>
          Interest: <strong className="text-amber-700">{formatCurrencyOrNumber(activePoint.cumulativeInterest)}</strong>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Balance and cumulative interest chart over time"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="tvmBalanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y Labels */}
          {yTicks.map((val, i) => {
            const y = yScale(val);
            return (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono tabular-nums"
                >
                  {formatCompact(val)}
                </text>
              </g>
            );
          })}

          {/* X Axis Labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
            const pVal = Math.round(maxPeriod * frac);
            const x = xScale(pVal);
            return (
              <text
                key={idx}
                x={x}
                y={height - 6}
                textAnchor={idx === 0 ? 'start' : idx === 4 ? 'end' : 'middle'}
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                P{pVal}
              </text>
            );
          })}

          {/* Area + Lines */}
          <path d={balanceArea} fill="url(#tvmBalanceFill)" />
          <path d={balancePath} fill="none" stroke="#2563eb" strokeWidth="2.2" />
          <path
            d={interestPath}
            fill="none"
            stroke="#d97706"
            strokeWidth="2"
            strokeDasharray="4 3"
          />

          {/* Interactive Hover Marker */}
          {hoverIdx !== null && points[hoverIdx] && (
            <g>
              <line
                x1={xScale(points[hoverIdx].period)}
                y1={pad.top}
                x2={xScale(points[hoverIdx].period)}
                y2={pad.top + innerH}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <circle
                cx={xScale(points[hoverIdx].period)}
                cy={yScale(points[hoverIdx].balance)}
                r="4"
                fill="#2563eb"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={xScale(points[hoverIdx].period)}
                cy={yScale(points[hoverIdx].cumulativeInterest)}
                r="3.5"
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Invisible hit area for scrubbing */}
          <rect
            x={pad.left}
            y={pad.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
              const idx = Math.round(relX * (points.length - 1));
              setHoverIdx(idx);
            }}
          />
        </svg>
      </div>
    </div>
  );
};
