// Monthly budget: overall limit + optional limits per category,
// with spent/remaining per category and 75% / 90% / 100% alerts.
import { useEffect, useState } from 'react';
import { AlertTriangle, Copy, RotateCcw, Save } from 'lucide-react';
import { useData } from '../context/DataContext';
import { budgetAlerts, budgetFor, categoryBudgetLines, monthSummary, txInMonth, type BudgetLevel } from '../lib/calculations';
import { paidFromOf } from '../types';
import { TransactionList } from '../components/TransactionList';
import { addMonths, formatMonth, formatPKR, sumAmounts } from '../lib/format';
import { Badge, Button, Card, CardTitle, ConfirmDialog, Input, MonthSwitcher, PageHeader, PlainInput, ProgressBar, cn } from '../components/ui';
import { validateAmount } from '../lib/validation';

const levelBadge: Record<BudgetLevel, { text: string; tone: 'slate' | 'green' | 'amber' | 'red' }> = {
  none: { text: 'No limit', tone: 'slate' },
  ok: { text: 'On track', tone: 'green' },
  warning: { text: '75%+ used', tone: 'amber' },
  critical: { text: '90%+ used', tone: 'red' },
  exceeded: { text: 'Limit reached', tone: 'red' },
};

export default function BudgetPage() {
  const { data, month, setMonth, saveBudget, resetBudget } = useData();
  const existing = budgetFor(data.budgets, month);
  const prev = budgetFor(data.budgets, addMonths(month, -1));
  const [total, setTotal] = useState('');
  const [limits, setLimits] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Load the saved budget into the form when the month (or saved data) changes.
  useEffect(() => {
    setTotal(existing ? String(existing.total) : '');
    setLimits(Object.fromEntries(Object.entries(existing?.categoryLimits ?? {}).map(([k, v]) => [k, String(v)])));
    setError('');
  }, [month, existing]);

  const s = monthSummary(data, month);
  const lines = categoryBudgetLines(data, month);
  const budgetTx = txInMonth(data.transactions, month).filter((t) => paidFromOf(t) === 'budget');
  const alerts = budgetAlerts(data, month);
  const limitSum = sumAmounts(Object.values(limits).map((v) => Number(v) || 0));
  const totalNum = Number(total) || 0;

  async function save() {
    const t = total.trim() === '' ? 0 : Number(total);
    const err = validateAmount(t, { allowZero: true });
    if (err) return setError(`Monthly budget: ${err}`);
    const parsed: Record<string, number> = {};
    for (const [id, v] of Object.entries(limits)) {
      if (v.trim() === '') continue;
      const n = Number(v);
      const e = validateAmount(n, { allowZero: true });
      if (e) return setError(`${data.categories.find((c) => c.id === id)?.name}: ${e}`);
      parsed[id] = n;
    }
    setError('');
    setSaving(true);
    await saveBudget(month, t, parsed);
    setSaving(false);
  }

  function copyPrevious() {
    if (!prev) return;
    setTotal(String(prev.total));
    setLimits(Object.fromEntries(Object.entries(prev.categoryLimits).map(([k, v]) => [k, String(v)])));
  }

  return (
    <>
      <PageHeader title="Budget" subtitle={`Plan and track spending for ${formatMonth(month)}`} actions={<MonthSwitcher month={month} onChange={setMonth} />} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardTitle subtitle={existing ? 'Saved budget for this month' : 'No budget saved for this month yet'}>Set budget</CardTitle>
          <div className="space-y-4">
            <Input
              label="Monthly budget (PKR)"
              type="number"
              min="0"
              step="100"
              inputMode="decimal"
              placeholder="e.g. 50000"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
            />
            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800/50">
              <div className="flex justify-between">
                <span className="text-slate-500">Category limits total</span>
                <span className="font-medium">{formatPKR(limitSum)}</span>
              </div>
              {totalNum > 0 && limitSum > totalNum && (
                <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Category limits add up to more than the monthly budget.
                </p>
              )}
              {totalNum > 0 && limitSum < totalNum && limitSum > 0 && (
                <p className="mt-1 text-xs text-slate-500">{formatPKR(totalNum - limitSum)} not assigned to any category.</p>
              )}
            </div>
            {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button icon={Save} onClick={save} disabled={saving}>
                {saving ? 'Saving…' : 'Save budget'}
              </Button>
              {prev && (
                <Button variant="secondary" icon={Copy} onClick={copyPrevious} title={`Copy from ${formatMonth(addMonths(month, -1))}`}>
                  Copy last month
                </Button>
              )}
              {existing && (
                <Button variant="ghost" icon={RotateCcw} onClick={() => setConfirmReset(true)}>
                  Reset
                </Button>
              )}
            </div>
            <p className="text-xs text-slate-500">Enter category limits in the table. Leave a limit empty for no limit. Each month has its own budget; past months are never changed automatically.</p>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle subtitle={s.hasBudget ? `${formatPKR(s.budgetExpenses)} spent from budget of ${formatPKR(s.budget)}` : `${formatPKR(s.budgetExpenses)} spent from budget`}>Overall</CardTitle>
          <ProgressBar pct={s.usagePct} className="h-3" />
          {s.incomeExpenses > 0 && (
            <p className="mt-2 text-xs text-slate-500">
              {formatPKR(s.incomeExpenses)} of expenses were paid from income and are not counted against this budget.
            </p>
          )}
          <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-slate-500">Spent</p>
              <p className="font-semibold">{formatPKR(s.budgetExpenses)}</p>
            </div>
            <div>
              <p className="text-slate-500">Remaining</p>
              <p className={cn('font-semibold', s.remaining < 0 && 'text-red-600')}>{s.hasBudget ? formatPKR(s.remaining) : '—'}</p>
            </div>
            <div>
              <p className="text-slate-500">Used</p>
              <p className="font-semibold">{s.usagePct !== null ? `${s.usagePct.toFixed(1)}%` : '—'}</p>
            </div>
          </div>
          {alerts.length > 0 && (
            <div className="mt-4 space-y-2">
              {alerts.map((a, i) => (
                <div
                  key={i}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
                    a.level === 'warning' ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300' : 'bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300',
                  )}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" /> {a.message}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-0">
        <div className="p-5 pb-3">
          <CardTitle subtitle="Set a limit for any category to track it. Only expenses paid from the budget count. Alerts appear at 75%, 90% and 100%.">Category budgets</CardTitle>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/60 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/30">
                <th className="px-5 py-2.5 font-medium">Category</th>
                <th className="w-40 px-3 py-2.5 font-medium">Limit (PKR)</th>
                <th className="px-3 py-2.5 text-right font-medium">Spent</th>
                <th className="px-3 py-2.5 text-right font-medium">Remaining</th>
                <th className="w-48 px-5 py-2.5 font-medium">Progress</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const b = levelBadge[l.level];
                return (
                  <tr key={l.category.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="px-5 py-3">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.category.color }} />
                        {l.category.name}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <PlainInput
                        type="number"
                        min="0"
                        step="100"
                        inputMode="decimal"
                        placeholder="No limit"
                        aria-label={`${l.category.name} limit`}
                        value={limits[l.category.id] ?? ''}
                        onChange={(e) => setLimits((x) => ({ ...x, [l.category.id]: e.target.value }))}
                        className="py-1.5"
                      />
                    </td>
                    <td className="px-3 py-3 text-right font-medium">{formatPKR(l.spent)}</td>
                    <td className={cn('px-3 py-3 text-right', l.limit > 0 && l.remaining < 0 && 'font-medium text-red-600')}>
                      {l.limit > 0 ? formatPKR(l.remaining) : '—'}
                    </td>
                    <td className="px-5 py-3">
                      {l.limit > 0 ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <Badge tone={b.tone}>{b.text}</Badge>
                            <span className="text-xs text-slate-500">{l.pct!.toFixed(0)}%</span>
                          </div>
                          <ProgressBar pct={l.pct} className="h-1.5" />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No limit set</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end border-t border-slate-100 p-4 dark:border-slate-800">
          <Button icon={Save} onClick={save} disabled={saving}>
            Save budget
          </Button>
        </div>
      </Card>

      <h3 className="mb-3 mt-6 font-semibold">Budget transactions · {formatMonth(month)}</h3>
      <TransactionList transactions={budgetTx} fixedType="expense" hideAccountFilter />

      <ConfirmDialog
        open={confirmReset}
        title="Reset this month's budget?"
        message={`This removes the overall and category budgets for ${formatMonth(month)}. Your transactions are not affected, and other months keep their budgets.`}
        confirmLabel="Reset budget"
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          setConfirmReset(false);
          await resetBudget(month);
        }}
      />
    </>
  );
}
