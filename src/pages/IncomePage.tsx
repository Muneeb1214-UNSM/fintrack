// Income section, in three tabs:
//   1. Income account        – income − expenses paid from income = remaining income
//   2. Income received       – salary, freelancing… by source, manage sources
//   3. Expenses from income  – expenses you paid directly out of income
// Expenses paid from the BUDGET are kept separate (Budget page / Dashboard → Budget account).

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '../context/DataContext';
import { monthSummary, txInMonth, type CategoryTotal } from '../lib/calculations';
import { formatMonth, formatPKR, sumAmounts } from '../lib/format';
import { paidFromOf, type PaidFrom, type TxType } from '../types';
import { Button, Card, CardTitle, MonthSwitcher, PageHeader } from '../components/ui';
import { TransactionList } from '../components/TransactionList';
import { TransactionForm } from '../components/TransactionForm';
import { CategoryManager } from '../components/CategoryManager';
import { IncomeAccountPanel, Tabs } from '../components/AccountPanels';

type Tab = 'account' | 'received' | 'spent';

function Breakdown({ title, total, rows, empty }: { title: string; total: number; rows: CategoryTotal[]; empty: string }) {
  return (
    <Card>
      <CardTitle>
        {title} · <span className="text-slate-500">{formatPKR(total)}</span>
      </CardTitle>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.categoryId}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </span>
                <span className="font-medium">
                  {formatPKR(c.amount)} <span className="font-normal text-slate-500">· {Math.round(c.share)}%</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${c.share}%`, background: c.color }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-slate-500">{empty}</p>
      )}
    </Card>
  );
}

export default function IncomePage() {
  const { data, month, setMonth, categoryById } = useData();
  const [tab, setTab] = useState<Tab>('account');
  const [adding, setAdding] = useState<{ type: TxType; paidFrom?: PaidFrom } | null>(null);
  const s = monthSummary(data, month);
  const monthTx = txInMonth(data.transactions, month);
  const received = monthTx.filter((t) => t.type === 'income');
  const spent = monthTx.filter((t) => paidFromOf(t) === 'income');

  // Category breakdown of the expenses paid from income.
  const byCat = new Map<string, number[]>();
  for (const t of spent) byCat.set(t.categoryId, [...(byCat.get(t.categoryId) ?? []), t.amount]);
  const spentRows: CategoryTotal[] = [...byCat.entries()]
    .map(([id, a]) => {
      const amount = sumAmounts(a);
      return { categoryId: id, name: categoryById(id)?.name ?? 'Unknown', color: categoryById(id)?.color ?? '#64748b', amount, share: s.incomeExpenses ? (amount / s.incomeExpenses) * 100 : 0 };
    })
    .sort((a, b) => b.amount - a.amount);

  return (
    <>
      <PageHeader
        title="Income"
        subtitle={`Income and expenses paid from income · ${formatMonth(month)}`}
        actions={
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <Button variant="secondary" icon={Plus} onClick={() => setAdding({ type: 'income' })}>
              Add income
            </Button>
            <Button icon={Plus} onClick={() => setAdding({ type: 'expense', paidFrom: 'income' })}>
              Expense from income
            </Button>
          </>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'account', label: 'Income account' },
          { value: 'received', label: `Income received (${received.length})` },
          { value: 'spent', label: `Expenses from income (${spent.length})` },
        ]}
      />

      {tab === 'account' && <IncomeAccountPanel />}

      {tab === 'received' && (
        <>
          <div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <Breakdown title="By source" total={s.income} rows={s.bySource} empty="No income recorded for this month." />
            </div>
            <CategoryManager kind="income" />
          </div>
          <TransactionList
            transactions={received}
            fixedType="income"
            hideAccountFilter
            emptyAction={<Button icon={Plus} onClick={() => setAdding({ type: 'income' })}>Add income</Button>}
          />
        </>
      )}

      {tab === 'spent' && (
        <>
          <div className="mb-4">
            <Breakdown title="Spent from income, by category" total={s.incomeExpenses} rows={spentRows} empty="No expenses paid from income this month." />
          </div>
          <TransactionList
            transactions={spent}
            fixedType="expense"
            hideAccountFilter
            emptyAction={<Button icon={Plus} onClick={() => setAdding({ type: 'expense', paidFrom: 'income' })}>Add expense from income</Button>}
          />
        </>
      )}

      <TransactionForm open={adding !== null} type={adding?.type} defaultPaidFrom={adding?.paidFrom} onClose={() => setAdding(null)} />
    </>
  );
}
