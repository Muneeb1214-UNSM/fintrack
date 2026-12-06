// Two separate "accounts", each with its own calculation:
//
//   BUDGET account:  Monthly budget − expenses paid from budget = remaining budget
//   INCOME account:  Income received − expenses paid from income = remaining income
//
// Every expense belongs to exactly one of them (the "Paid from" choice on the form).

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowDownCircle, Gauge, Plus, Target, TrendingUp, Wallet } from 'lucide-react';
import { useData } from '../context/DataContext';
import { budgetAlerts, monthSummary, txInMonth } from '../lib/calculations';
import { formatMonth, formatPKR } from '../lib/format';
import { paidFromOf, type PaidFrom, type TxType } from '../types';
import { Button, Card, ProgressBar, cn } from './ui';
import { StatCard } from './StatCard';
import { TransactionList } from './TransactionList';
import { TransactionForm } from './TransactionForm';

/** Simple tab bar used by the Dashboard and Income page. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  // A white "pill" slides under the selected tab.
  const wrap = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
      if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [value, tabs.length]);

  return (
    <div ref={wrap} className="relative mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-slate-200/60 p-1 dark:bg-slate-800/70" role="tablist">
      {pill && (
        <span
          aria-hidden="true"
          className="absolute top-1 bottom-1 rounded-xl bg-white shadow-sm transition-all duration-300 ease-out dark:bg-slate-950"
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            'relative z-10 flex-1 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-200',
            value === t.value ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function FormulaNote({ children }: { children: ReactNode }) {
  return <p className="mb-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">{children}</p>;
}

type Adding = { type: TxType; paidFrom?: PaidFrom } | null;

export function BudgetAccountPanel() {
  const { data, month } = useData();
  const [adding, setAdding] = useState<Adding>(null);
  const s = monthSummary(data, month);
  const alerts = budgetAlerts(data, month);
  const txs = txInMonth(data.transactions, month).filter((t) => paidFromOf(t) === 'budget');

  return (
    <>
      <FormulaNote>
        <strong>Budget account:</strong> Monthly budget − expenses paid from budget = remaining budget. Expenses paid from income are <strong>not</strong> counted here.
      </FormulaNote>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly budget" value={s.hasBudget ? formatPKR(s.budget) : 'Not set'} icon={Target} tone="blue" valueClass={!s.hasBudget ? 'text-slate-400' : undefined} sub={formatMonth(month)} />
        <StatCard label="Spent from budget" value={formatPKR(s.budgetExpenses)} icon={ArrowDownCircle} tone="red" sub={`${s.budgetExpenseCount} expense${s.budgetExpenseCount === 1 ? '' : 's'}`} />
        <StatCard
          label="Remaining budget"
          value={s.hasBudget ? formatPKR(s.remaining) : '—'}
          icon={Wallet}
          tone={s.hasBudget && s.remaining < 0 ? 'red' : 'violet'}
          valueClass={s.hasBudget && s.remaining < 0 ? 'text-red-600 dark:text-red-400' : undefined}
          sub={s.hasBudget ? (s.remaining < 0 ? 'Over budget' : 'Budget − budget expenses') : 'Set a budget on the Budget page'}
        />
        <StatCard
          label="Budget used"
          value={s.usagePct !== null ? `${s.usagePct.toFixed(1)}%` : '—'}
          icon={Gauge}
          tone={s.usagePct !== null && s.usagePct >= 90 ? 'red' : s.usagePct !== null && s.usagePct >= 75 ? 'amber' : 'slate'}
          sub={s.hasBudget ? `${formatPKR(s.budgetExpenses)} of ${formatPKR(s.budget)}` : '—'}
        />
      </div>
      <Card className="mt-4">
        <ProgressBar pct={s.usagePct} className="h-3" />
        {alerts.length > 0 ? (
          <ul className="mt-4 space-y-1.5">
            {alerts.map((a, i) => (
              <li key={i} className={cn('flex items-center gap-2 text-sm', a.level === 'warning' ? 'text-amber-700 dark:text-amber-400' : 'text-red-700 dark:text-red-400')}>
                <AlertTriangle className="h-4 w-4 shrink-0" /> {a.message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-500">{s.hasBudget ? 'No budget alerts. You are within your limits.' : 'No budget set for this month.'}</p>
        )}
      </Card>
      <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Budget transactions</h3>
        <Button icon={Plus} onClick={() => setAdding({ type: 'expense', paidFrom: 'budget' })}>
          Add budget expense
        </Button>
      </div>
      <TransactionList transactions={txs} fixedType="expense" hideAccountFilter />
      <TransactionForm open={adding !== null} type={adding?.type} defaultPaidFrom={adding?.paidFrom} onClose={() => setAdding(null)} />
    </>
  );
}

export function IncomeAccountPanel({ showList = true }: { showList?: boolean }) {
  const { data, month } = useData();
  const [adding, setAdding] = useState<Adding>(null);
  const s = monthSummary(data, month);
  const txs = txInMonth(data.transactions, month).filter((t) => t.type === 'income' || paidFromOf(t) === 'income');

  return (
    <>
      <FormulaNote>
        <strong>Income account:</strong> Income received − expenses paid from income = remaining income. Expenses paid from the budget are <strong>not</strong> counted here.
      </FormulaNote>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Income received" value={formatPKR(s.income)} icon={TrendingUp} tone="emerald" sub={`${s.incomeCount} income record${s.incomeCount === 1 ? '' : 's'}`} />
        <StatCard label="Spent from income" value={formatPKR(s.incomeExpenses)} icon={ArrowDownCircle} tone="red" sub={`${s.incomeExpenseCount} expense${s.incomeExpenseCount === 1 ? '' : 's'}`} />
        <StatCard
          label="Remaining income"
          value={formatPKR(s.incomeRemaining)}
          icon={Wallet}
          tone={s.incomeRemaining < 0 ? 'red' : 'violet'}
          valueClass={s.incomeRemaining < 0 ? 'text-red-600 dark:text-red-400' : undefined}
          sub={s.incomeRemaining < 0 ? 'Spent more than received' : 'Income − income expenses'}
        />
        <StatCard
          label="Income used"
          value={s.incomeUsedPct !== null ? `${s.incomeUsedPct.toFixed(1)}%` : '—'}
          icon={Gauge}
          tone={s.incomeUsedPct !== null && s.incomeUsedPct >= 90 ? 'red' : s.incomeUsedPct !== null && s.incomeUsedPct >= 75 ? 'amber' : 'slate'}
          sub={s.income > 0 ? `${formatPKR(s.incomeExpenses)} of ${formatPKR(s.income)}` : 'No income recorded'}
        />
      </div>
      <Card className="mt-4">
        <ProgressBar pct={s.incomeUsedPct} className="h-3" />
        <p className="mt-3 text-sm text-slate-500">
          {s.income > 0
            ? s.incomeRemaining >= 0
              ? `${formatPKR(s.incomeRemaining)} of this month's income has not been spent directly.`
              : `Expenses paid from income are ${formatPKR(Math.abs(s.incomeRemaining))} more than the income received.`
            : 'Record your income to see this account.'}
        </p>
      </Card>
      {showList && (
        <>
          <div className="mb-3 mt-6 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Income transactions</h3>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Plus} onClick={() => setAdding({ type: 'income' })}>
                Add income
              </Button>
              <Button icon={Plus} onClick={() => setAdding({ type: 'expense', paidFrom: 'income' })}>
                Add expense from income
              </Button>
            </div>
          </div>
          <TransactionList transactions={txs} hideAccountFilter />
        </>
      )}
      <TransactionForm open={adding !== null} type={adding?.type} defaultPaidFrom={adding?.paidFrom} onClose={() => setAdding(null)} />
    </>
  );
}
