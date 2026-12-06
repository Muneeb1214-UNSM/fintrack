import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from './ui';

const tones = {
  emerald: { icon: 'from-emerald-500 to-teal-500 shadow-emerald-500/30', bar: 'from-emerald-400/0 via-emerald-400/60 to-emerald-400/0' },
  blue: { icon: 'from-sky-500 to-blue-600 shadow-blue-500/30', bar: 'from-blue-400/0 via-blue-400/60 to-blue-400/0' },
  red: { icon: 'from-rose-500 to-red-600 shadow-red-500/30', bar: 'from-red-400/0 via-red-400/60 to-red-400/0' },
  violet: { icon: 'from-violet-500 to-purple-600 shadow-violet-500/30', bar: 'from-violet-400/0 via-violet-400/60 to-violet-400/0' },
  amber: { icon: 'from-amber-400 to-orange-500 shadow-amber-500/30', bar: 'from-amber-400/0 via-amber-400/60 to-amber-400/0' },
  slate: { icon: 'from-slate-500 to-slate-700 shadow-slate-500/30', bar: 'from-slate-400/0 via-slate-400/50 to-slate-400/0' },
};

export function StatCard({
  label, value, icon: Icon, tone = 'slate', sub, valueClass,
}: { label: string; value: ReactNode; icon: LucideIcon; tone?: keyof typeof tones; sub?: ReactNode; valueClass?: string }) {
  const t = tones[tone];
  return (
    <div className="lift group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className={cn('absolute inset-x-0 top-0 h-px bg-gradient-to-r', t.bar)} />
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        <div className={cn('rounded-xl bg-gradient-to-br p-2 text-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6', t.icon)}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className={cn('mt-2 text-2xl font-bold tracking-tight', valueClass)}>{value}</p>
      {sub && <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
    </div>
  );
}
