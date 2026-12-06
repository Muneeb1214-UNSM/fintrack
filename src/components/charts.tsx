// Shared chart helpers so every Recharts chart looks the same in light/dark mode.
import type { TooltipProps } from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { formatPKR } from '../lib/format';

export const CHART = { income: '#10b981', expenses: '#ef4444', savings: '#6366f1', neutral: '#3b82f6' };

export function useChartColors() {
  const { isDark } = useTheme();
  return {
    grid: isDark ? '#1e293b' : '#f1f5f9',
    axis: isDark ? '#64748b' : '#94a3b8',
    cursor: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.15)',
  };
}

export function MoneyTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label !== undefined && <p className="mb-1 font-medium text-slate-700 dark:text-slate-200">{label}</p>}
      {payload.map((p) => (
        <p key={String(p.dataKey ?? p.name)} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: (p.payload?.fill as string) ?? p.color }} />
          <span className="capitalize">{p.name}:</span>
          <span className="font-semibold">{formatPKR(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

export function ChartEmpty({ text = 'No data for this period yet.' }: { text?: string }) {
  return <div className="flex h-full min-h-48 items-center justify-center text-sm text-slate-400">{text}</div>;
}
