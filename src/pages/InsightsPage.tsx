// Smart Financial Assistant: rule-based insights from your own data.
import { AlertOctagon, AlertTriangle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { useData } from '../context/DataContext';
import { generateInsights, type Insight } from '../lib/insights';
import { formatMonth } from '../lib/format';
import { Card, MonthSwitcher, PageHeader, cn } from '../components/ui';

const toneStyle = {
  good: { icon: CheckCircle2, cls: 'border-emerald-200 bg-emerald-50/60 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100', iconCls: 'text-emerald-600' },
  info: { icon: Info, cls: 'border-blue-200 bg-blue-50/60 text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-100', iconCls: 'text-blue-600' },
  warning: { icon: AlertTriangle, cls: 'border-amber-200 bg-amber-50/60 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100', iconCls: 'text-amber-600' },
  danger: { icon: AlertOctagon, cls: 'border-red-200 bg-red-50/60 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100', iconCls: 'text-red-600' },
};

export function InsightItem({ insight, compact }: { insight: Insight; compact?: boolean }) {
  const t = toneStyle[insight.tone];
  const Icon = t.icon;
  return (
    <div className={cn('flex gap-3 rounded-xl border', compact ? 'p-3' : 'p-4', t.cls)}>
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', t.iconCls)} />
      <div>
        {!compact && <p className="text-sm font-semibold">{insight.title}</p>}
        <p className={cn('text-sm', !compact && 'mt-0.5 opacity-90')}>{insight.message}</p>
      </div>
    </div>
  );
}

export default function InsightsPage() {
  const { data, month, setMonth } = useData();
  const insights = generateInsights(data, month);
  const order = { danger: 0, warning: 1, good: 2, info: 3 };
  const sorted = [...insights].sort((a, b) => order[a.tone] - order[b.tone]);

  return (
    <>
      <PageHeader title="Financial assistant" subtitle={`Insights for ${formatMonth(month)}`} actions={<MonthSwitcher month={month} onChange={setMonth} />} />
      <Card className="mb-4 flex items-start gap-3 bg-gradient-to-br from-violet-50 to-white dark:from-violet-950/30 dark:to-slate-900">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-violet-500" />
        <p className="text-sm text-slate-600 dark:text-slate-300">
          These insights come from simple, transparent rules applied to the transactions and budgets you recorded. They compare this month with the previous one and with your budget.
          They are not financial advice, and anything you haven't recorded isn't included.
        </p>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {sorted.map((i) => (
          <InsightItem key={i.id} insight={i} />
        ))}
      </div>
    </>
  );
}
