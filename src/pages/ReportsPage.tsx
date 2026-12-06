// Monthly financial report with comparison to the previous month,
// exportable as PDF or CSV.
import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, FileDown, FileSpreadsheet, Info, Minus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { buildMonthlyReport } from '../lib/report';
import { downloadFile, reportCsv, reportPdf } from '../lib/exporters';
import { addMonths, formatDate, formatMonth, formatPKR } from '../lib/format';
import { Button, Card, CardTitle, MonthSwitcher, PageHeader, ProgressBar, cn } from '../components/ui';
import { useToast } from '../context/ToastContext';

/** Shows "+12%" with an arrow. `goodWhenUp` decides the colour. */
function Change({ value, goodWhenUp }: { value: number | null; goodWhenUp: boolean }) {
  if (value === null) return <span className="text-xs text-slate-400">no previous data</span>;
  if (Math.abs(value) < 0.5)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-slate-500">
        <Minus className="h-3 w-3" /> same
      </span>
    );
  const up = value > 0;
  const good = up === goodWhenUp;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium', good ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
      <Icon className="h-3 w-3" />
      {Math.abs(value).toFixed(0)}%
    </span>
  );
}

function Row({ label, value, prev, change }: { label: string; value: string; prev?: string; change?: ReactNode }) {
  return (
    <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
      <td className="py-3 pr-3 text-slate-500">{label}</td>
      <td className="py-3 pr-3 text-right font-semibold">{value}</td>
      <td className="hidden py-3 pr-3 text-right text-slate-500 sm:table-cell">{prev ?? ''}</td>
      <td className="py-3 text-right">{change}</td>
    </tr>
  );
}

export default function ReportsPage() {
  const { data, month, setMonth } = useData();
  const { user } = useAuth();
  const toast = useToast();
  const r = buildMonthlyReport(data, month);
  const c = r.current;
  const p = r.previous;
  const hasData = c.incomeCount + c.expenseCount > 0;

  async function exportPdf() {
    try {
      await reportPdf(r, user?.name ?? '');
    } catch {
      toast.error('Could not create the PDF. Try the CSV export instead.');
    }
  }

  return (
    <>
      <PageHeader
        title="Monthly report"
        subtitle={`Financial summary for ${r.monthLabel}`}
        actions={
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <Button variant="secondary" icon={FileSpreadsheet} disabled={!hasData} onClick={() => downloadFile(`financial-report-${month}.csv`, reportCsv(r), 'text/csv;charset=utf-8')}>
              CSV
            </Button>
            <Button icon={FileDown} disabled={!hasData} onClick={exportPdf}>
              PDF
            </Button>
          </>
        }
      />

      {r.isPartial && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          <Info className="h-4 w-4 shrink-0" />
          This month is still in progress. The report covers transactions recorded so far.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle subtitle={`Compared with ${formatMonth(addMonths(month, -1))}`}>Summary</CardTitle>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-2 text-left font-medium">Metric</th>
                <th className="pb-2 text-right font-medium">This month</th>
                <th className="hidden pb-2 text-right font-medium sm:table-cell">Previous</th>
                <th className="pb-2 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              <Row label="Total income" value={formatPKR(c.income)} prev={formatPKR(p.income)} change={<Change value={r.changes.income} goodWhenUp />} />
              <Row label="Total expenses" value={formatPKR(c.expenses)} prev={formatPKR(p.expenses)} change={<Change value={r.changes.expenses} goodWhenUp={false} />} />
              <Row label="Savings" value={formatPKR(c.savings)} prev={formatPKR(p.savings)} change={<Change value={r.changes.savings} goodWhenUp />} />
              <Row label="Spent from budget" value={formatPKR(c.budgetExpenses)} prev={formatPKR(p.budgetExpenses)} />
              <Row label="Spent from income" value={formatPKR(c.incomeExpenses)} prev={formatPKR(p.incomeExpenses)} />
              <Row label="Remaining income" value={formatPKR(c.incomeRemaining)} prev={formatPKR(p.incomeRemaining)} />
              <Row label="Monthly budget" value={c.hasBudget ? formatPKR(c.budget) : 'Not set'} prev={p.hasBudget ? formatPKR(p.budget) : 'Not set'} />
              <Row label="Remaining budget" value={c.hasBudget ? formatPKR(c.remaining) : '—'} prev={p.hasBudget ? formatPKR(p.remaining) : '—'} />
              <Row
                label="Budget utilization"
                value={c.usagePct !== null ? `${c.usagePct.toFixed(1)}%` : '—'}
                prev={p.usagePct !== null ? `${p.usagePct.toFixed(1)}%` : '—'}
              />
              <Row label="Average daily spending" value={formatPKR(c.avgDailySpending)} prev={formatPKR(p.avgDailySpending)} />
              <Row label="Savings rate" value={c.savingsRate !== null ? `${c.savingsRate.toFixed(1)}%` : '—'} prev={p.savingsRate !== null ? `${p.savingsRate.toFixed(1)}%` : '—'} />
            </tbody>
          </table>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card>
            <p className="text-sm text-slate-500">Most expensive category</p>
            {r.topCategory ? (
              <>
                <p className="mt-1 flex items-center gap-2 text-lg font-semibold">
                  <span className="h-3 w-3 rounded-full" style={{ background: r.topCategory.color }} />
                  {r.topCategory.name}
                </p>
                <p className="text-sm text-slate-500">
                  {formatPKR(r.topCategory.amount)} · {Math.round(r.topCategory.share)}% of spending
                </p>
              </>
            ) : (
              <p className="mt-1 text-slate-400">—</p>
            )}
          </Card>
          <Card>
            <p className="text-sm text-slate-500">Highest single expense</p>
            {r.highestExpense ? (
              <>
                <p className="mt-1 text-lg font-semibold">{formatPKR(r.highestExpense.amount)}</p>
                <p className="text-sm text-slate-500">
                  {r.highestExpense.title} · {formatDate(r.highestExpense.date)}
                </p>
              </>
            ) : (
              <p className="mt-1 text-slate-400">—</p>
            )}
          </Card>
          <Card>
            <p className="mb-2 text-sm text-slate-500">Budget utilization</p>
            <ProgressBar pct={c.usagePct} className="h-3" />
            <p className="mt-2 text-sm">{c.usagePct !== null ? `${c.usagePct.toFixed(1)}% of ${formatPKR(c.budget)}` : 'No budget set'}</p>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle>Overview</CardTitle>
          <div className="space-y-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {r.overview.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle>Spending by category</CardTitle>
          {c.byCategory.length ? (
            <ul className="space-y-3">
              {c.byCategory.map((x) => (
                <li key={x.categoryId}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{x.name}</span>
                    <span className="font-medium">{formatPKR(x.amount)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full" style={{ width: `${x.share}%`, background: x.color }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">No expenses recorded.</p>
          )}
        </Card>
      </div>
    </>
  );
}
