import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from './ui';

const tones = {
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400',
  red: 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export function StatCard({
  label, value, icon: Icon, tone = 'slate', sub, valueClass,
}: { label: string; value: ReactNode; icon: LucideIcon; tone?: keyof typeof tones; sub?: ReactNode; valueClass?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <div className={cn('rounded-xl p-2', tones[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className={cn('mt-2 text-2xl font-semibold tracking-tight', valueClass)}>{value}</p>
      {sub && <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
    </div>
  );
}
