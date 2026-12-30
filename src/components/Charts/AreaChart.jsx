import { useId, useState } from 'react';
import ChartTooltip from './ChartTooltip.jsx';
import { AXIS_TEXT, GRID_COLOR, SURFACE, formatTick, niceTicks, useElementWidth } from './chartTheme.js';

const PAD = { top: 16, right: 20, bottom: 28, left: 40 };

// Smooth line through the points that never rises above or falls below them
// (monotone cubic), so the curve does not show values that are not there.
function smoothPath(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  const slope = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const tangent = pts.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === pts.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return pts.slice(1).reduce((d, [x, y], i) => {
    const [px, py] = pts[i];
    const third = (x - px) / 3;
    return `${d} C${px + third},${py + tangent[i] * third} ${x - third},${y - tangent[i + 1] * third} ${x},${y}`;
  }, `M${pts[0][0]},${pts[0][1]}`);
}

/**
 * Compact area chart: a smooth line per series over a soft fade. Moving over
 * it (or the arrow keys) shows a guide line and that month's values.
 */
export default function AreaChart({ labels, series, format = formatTick, height = 220 }) {
  const [ref, width] = useElementWidth();
  const [hover, setHover] = useState(null);
  const gradientId = useId().replace(/:/g, '');

  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const base = PAD.top + plotH;
  const last = labels.length - 1;
  const ticks = niceTicks(Math.max(...series.flatMap((s) => s.values)), 3);
  const max = ticks[ticks.length - 1];
  const step = last > 0 ? plotW / last : 0;
  const x = (i) => PAD.left + step * i;
  const y = (v) => base - (v / max) * plotH;
  const active = hover ?? last;

  function handleMove(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round((e.clientX - box.left - PAD.left) / (step || 1));
    setHover(Math.max(0, Math.min(last, i)));
  }

  function handleKey(e) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setHover(Math.max(0, Math.min(last, active + move)));
  }

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${series.map((s) => s.name).join(' and ')} by month`}
          tabIndex={0}
          className="touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          onPointerMove={handleMove}
          onPointerDown={handleMove}
          onPointerLeave={() => setHover(null)}
          onKeyDown={handleKey}
          onBlur={() => setHover(null)}
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.name} id={`${gradientId}-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity={series.length > 1 ? 0.14 : 0.22} />
                <stop offset="1" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID_COLOR} />
              <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill={AXIS_TEXT}>
                {formatTick(t)}
              </text>
            </g>
          ))}
          {labels.map((label, i) => (
            <text
              key={label}
              x={x(i)}
              y={height - 6}
              textAnchor="middle"
              fontSize="11"
              fontWeight={hover === i ? 600 : 400}
              fill={AXIS_TEXT}
            >
              {label}
            </text>
          ))}

          {series.map((s, i) => {
            const line = smoothPath(s.values.map((v, m) => [x(m), y(v)]));
            return (
              <g key={s.name}>
                <path d={`${line} L${x(last)},${base} L${x(0)},${base} Z`} fill={`url(#${gradientId}-${i})`} className="animate-fade-in" />
                <path d={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" pathLength="1" className="animate-draw-line" />
              </g>
            );
          })}

          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={base} stroke={AXIS_TEXT} strokeOpacity="0.5" strokeDasharray="3 3" />
          )}
          {series.map((s) => (
            <g key={s.name}>
              <circle cx={x(active)} cy={y(s.values[active])} r="9" fill={s.color} opacity="0.15" />
              <circle cx={x(active)} cy={y(s.values[active])} r="4.5" fill={s.color} stroke={SURFACE} strokeWidth="2" />
            </g>
          ))}
        </svg>
      )}
      {hover !== null && (
        <ChartTooltip
          x={x(hover)}
          y={PAD.top}
          containerWidth={width}
          title={labels[hover]}
          rows={series.map((s) => ({ name: s.name, color: s.color, value: format(s.values[hover]) }))}
        />
      )}
    </div>
  );
}
