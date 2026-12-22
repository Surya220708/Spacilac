import type { ReactNode } from 'react';

function MiniSparkline({
  data,
  stroke,
  id,
}: {
  data: number[];
  stroke: string;
  id: string;
}) {
  if (data.length < 2) return null;
  const width = 68;
  const height = 26;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = Math.max(1, max - min);
  const stepX = width / (data.length - 1);

  const pts = data.map((v, i) => {
    const x = i * stepX;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return [x, y] as const;
  });

  const linePath = pts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;
  const [lastX, lastY] = pts[pts.length - 1];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={lastX} cy={lastY} r={2.5} fill={stroke} />
    </svg>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
  accent,
  action,
  sparkline,
}: {
  label: string;
  value: string;
  subtext: string;
  accent?: 'teal' | 'emerald' | 'amber' | 'red' | 'slate';
  action?: ReactNode;
  sparkline?: number[];
}) {
  const accentColor =
    accent === 'teal'
      ? 'text-[#0F766E] dark:text-[#2DD4BF]'
      : accent === 'emerald'
        ? 'text-emerald-700 dark:text-emerald-400'
        : accent === 'amber'
          ? 'text-amber-700 dark:text-amber-400'
          : accent === 'red'
            ? 'text-red-700 dark:text-red-400'
            : 'text-slate-500 dark:text-slate-400';

  const strokeColor =
    accent === 'emerald'
      ? '#10B981'
      : accent === 'amber'
        ? '#F59E0B'
        : accent === 'red'
          ? '#EF4444'
          : '#0D9488';

  const gradId = `spark-${label.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;

  return (
    <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between transition-colors hover:border-slate-300 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
        {action}
      </div>
      <div className="mt-2 flex items-end justify-between gap-2 min-w-0">
        <div className="text-[22px] font-bold text-[#0F172A] dark:text-white tabular-nums tracking-tight leading-none whitespace-nowrap">
          {value}
        </div>
        {sparkline && sparkline.length >= 2 && (
          <MiniSparkline data={sparkline} stroke={strokeColor} id={gradId} />
        )}
      </div>
      <div className={`mt-2 text-xs ${accentColor}`}>{subtext}</div>
    </div>
  );
}

export function StatusText({
  label,
  tone = 'slate',
}: {
  label: string;
  tone?: 'emerald' | 'teal' | 'amber' | 'red' | 'slate' | 'sky';
}) {
  const cls =
    tone === 'emerald'
      ? 'text-emerald-700 dark:text-emerald-400'
      : tone === 'teal'
        ? 'text-[#0F766E] dark:text-[#2DD4BF]'
        : tone === 'amber'
          ? 'text-amber-700 dark:text-amber-400'
          : tone === 'red'
            ? 'text-red-700 dark:text-red-400'
            : tone === 'sky'
              ? 'text-sky-700 dark:text-sky-400'
              : 'text-slate-600 dark:text-slate-400';
  return <span className={`text-xs font-medium whitespace-nowrap ${cls}`}>{label}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
