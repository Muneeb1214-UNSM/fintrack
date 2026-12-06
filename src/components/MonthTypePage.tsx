// Shared layout for the Income and Expenses pages: month switcher, a
// breakdown by source/category, and the month's list of records.
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '../context/DataContext';
import { monthSummary, txInMonth } from '../lib/calculations';
import { formatMonth, formatPKR } from '../lib/format';
import type { TxType } from '../types';
import { Button, Card, CardTitle, MonthSwitcher, PageHeader } from './ui';
import { TransactionList } from './TransactionList';
import { TransactionForm } from './TransactionForm';
import { CategoryManager } from './CategoryManager';

export function MonthTypePage({ type }: { type: TxType }) {
  const { data, month, setMonth } = useData();
  const [adding, setAdding] = useState(false);
  const s = monthSummary(data, month);
  const isIncome = type === 'income';
  const breakdown = isIncome ? s.bySource : s.byCategory;
  const total = isIncome ? s.income : s.expenses;
  const txs = txInMonth(data.transactions, month).filter((t) => t.type === type);
  const label = isIncome ? 'Income' : 'Expense';

  return (
    <>
      <PageHeader
        title={isIncome ? 'Income' : 'Expenses'}
        subtitle={`${isIncome ? 'Money received' : 'Money spent'} in ${formatMonth(month)}`}
        actions={
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            <Button icon={Plus} onClick={() => setAdding(true)}>
              Add {label.toLowerCase()}
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardTitle subtitle={`${txs.length} record${txs.length === 1 ? '' : 's'}`}>
            {isIncome ? 'By source' : 'By category'} · <span className={isIncome ? 'text-emerald-600 dark:text-emerald-400' : ''}>{formatPKR(total)}</span>
          </CardTitle>
          {breakdown.length ? (
            <ul className="space-y-3">
              {breakdown.map((c) => (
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
            <p className="py-6 text-center text-sm text-slate-500">No {label.toLowerCase()}s recorded for this month.</p>
          )}
        </Card>
        <CategoryManager kind={type} />
      </div>

      <TransactionList transactions={txs} fixedType={type} emptyAction={<Button icon={Plus} onClick={() => setAdding(true)}>Add {label.toLowerCase()}</Button>} />
      <TransactionForm open={adding} type={type} onClose={() => setAdding(false)} />
    </>
  );
}
