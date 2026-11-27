import type { AssessmentDimension } from '../types';

interface PsychometricProfileChartProps {
  dimensions: AssessmentDimension[];
  compact?: boolean;
}

const TYPE_ACCENTS: Record<
  AssessmentDimension['dimensionType'],
  { bar: string; text: string; label: string }
> = {
  strength: {
    bar: 'from-emerald-400 to-teal-400',
    text: 'text-emerald-300',
    label: 'Strength',
  },
  aptitude: {
    bar: 'from-sky-400 to-blue-400',
    text: 'text-sky-300',
    label: 'Aptitude',
  },
  interest: {
    bar: 'from-violet-400 to-indigo-400',
    text: 'text-violet-300',
    label: 'Interest',
  },
  career_match: {
    bar: 'from-indigo-400 to-sky-300',
    text: 'text-sky-200',
    label: 'Career Match',
  },
  development_area: {
    bar: 'from-amber-400 to-orange-400',
    text: 'text-amber-300',
    label: 'Growth Focus',
  },
};

export function PsychometricProfileChart({
  dimensions,
  compact = false,
}: PsychometricProfileChartProps) {
  if (dimensions.length === 0) return null;

  const radarItems = dimensions.slice(0, 6);
  const cx = 110;
  const cy = 110;
  const maxR = 76;
  const ringSteps = [0.33, 0.66, 1];

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / radarItems.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const polygonPoints = radarItems
    .map((d, idx) => {
      const pt = getPoint(idx, Math.max(0.12, Math.min(1, d.scoreNumeric / 100)));
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div
      className={`grid grid-cols-1 ${
        compact ? 'md:grid-cols-12' : 'lg:grid-cols-12'
      } gap-6 items-center`}
    >
      {/* Radar Geometry (only when 3+ dimensions exist) */}
      {radarItems.length >= 3 && (
        <div
          className={`${
            compact ? 'md:col-span-5' : 'lg:col-span-5'
          } flex flex-col items-center justify-center`}
        >
          <svg
            viewBox="0 0 220 220"
            className="w-48 h-48 sm:w-52 sm:h-52"
            role="img"
            aria-label="Psychometric dimension score radar"
          >
            {ringSteps.map((step) => {
              const pts = radarItems
                .map((_, idx) => {
                  const p = getPoint(idx, step);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={step}
                  points={pts}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeWidth="1"
                />
              );
            })}

            {radarItems.map((_, idx) => {
              const outer = getPoint(idx, 1);
              return (
                <line
                  key={`axis-${idx}`}
                  x1={cx}
                  y1={cy}
                  x2={outer.x}
                  y2={outer.y}
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth="1"
                />
              );
            })}

            <polygon
              points={polygonPoints}
              fill="rgba(56, 189, 248, 0.22)"
              stroke="#38BDF8"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {radarItems.map((dim, idx) => {
              const pt = getPoint(idx, Math.max(0.12, Math.min(1, dim.scoreNumeric / 100)));
              const labelPt = getPoint(idx, 1.18);
              const shortLabel =
                dim.displayLabel.length > 13
                  ? `${dim.displayLabel.slice(0, 12)}…`
                  : dim.displayLabel;
              return (
                <g key={dim.id}>
                  <circle cx={pt.x} cy={pt.y} r="3.5" fill="#34D399" stroke="#090E23" strokeWidth="1.5" />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-slate-300 text-[9px] font-medium"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Tabular Score Breakdown Bars */}
      <div
        className={`${
          radarItems.length >= 3
            ? compact
              ? 'md:col-span-7'
              : 'lg:col-span-7'
            : 'col-span-full'
        } space-y-3`}
      >
        {dimensions.map((dim) => {
          const accent = TYPE_ACCENTS[dim.dimensionType];
          const pct = Math.max(0, Math.min(100, dim.scoreNumeric));
          return (
            <div key={dim.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {dim.displayLabel}
                  </p>
                  <p className="text-xs text-slate-400">
                    <span className={accent.text}>{accent.label}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{dim.scoreBand}</span>
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-white shrink-0">
                  {pct}/100
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-indigo-950/90 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${accent.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
