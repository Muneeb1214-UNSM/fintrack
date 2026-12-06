// A searchable, filterable, sortable list of transactions with edit/delete.
// Used by the Income, Expenses and Transaction History pages.

import { useMemo, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Pencil, Repeat, Search, Trash2, Receipt, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PAID_FROM_LABEL, PAYMENT_METHODS, paidFromOf, type PaidFrom, type Transaction, type TxType } from '../types';
import { formatDate, formatPKR, sumAmounts } from '../lib/format';
import { Badge, Card, ConfirmDialog, EmptyState, IconButton, PlainInput, PlainSelect, cn } from './ui';
import { TransactionForm } from './TransactionForm';

type Sort = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

/**
 * Which account a transaction belongs to:
 * income received and expenses paid from income -> 'income'; budget expenses -> 'budget'.
 */
export const accountOf = (t: Transaction): PaidFrom => paidFromOf(t) ?? 'income';

export function AccountBadge({ t }: { t: Transaction }) {
  const a = accountOf(t);
  return <Badge tone={a === 'budget' ? 'blue' : 'green'}>{PAID_FROM_LABEL[a]}</Badge>;
}

interface Props {
  transactions: Transaction[];
  /** When set, the list only ever shows this type and hides the type filter. */
  fixedType?: TxType;
  /** Hide the Budget/Income account filter (e.g. when the list is already one account). */
  hideAccountFilter?: boolean;
  emptyAction?: ReactNode;
}

export function TransactionList({ transactions, fixedType, emptyAction, hideAccountFilter }: Props) {
  const { data, categoryById, deleteTransaction } = useData();
  const [q, setQ] = useState('');
  const [type, setType] = useState<'' | TxType>('');
  const [cat, setCat] = useState('');
  const [method, setMethod] = useState('');
  const [account, setAccount] = useState<'' | PaidFrom>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<Sort>('date-desc');
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const effectiveType = fixedType ?? type;
  const catOptions = data.categories
    .filter((c) => !effectiveType || c.kind === effectiveType)
    .sort((a, b) => a.name.localeCompare(b.name));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (effectiveType && t.type !== effectiveType) return false;
      if (cat && t.categoryId !== cat) return false;
      if (method && t.paymentMethod !== method) return false;
      if (account && accountOf(t) !== account) return false;
      if (from && t.date < from) return false;
      if (to && t.date > to) return false;
      if (needle) {
        const hay = `${t.title} ${t.notes} ${categoryById(t.categoryId)?.name ?? ''} ${t.paymentMethod}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const cmp: Record<Sort, (a: Transaction, b: Transaction) => number> = {
      'date-desc': (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      'date-asc': (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
      'amount-desc': (a, b) => b.amount - a.amount,
      'amount-asc': (a, b) => a.amount - b.amount,
    };
    return list.sort(cmp[sort]);
    // categoryById depends on data.categories
  }, [transactions, effectiveType, cat, method, account, from, to, q, sort, categoryById]);

  const filtered = q || cat || method || account || from || to || (!fixedType && type);
  const totalIn = sumAmounts(rows.filter((r) => r.type === 'income').map((r) => r.amount));
  const totalOut = sumAmounts(rows.filter((r) => r.type === 'expense').map((r) => r.amount));

  const clear = () => {
    setQ('');
    setType('');
    setCat('');
    setMethod('');
    setAccount('');
    setFrom('');
    setTo('');
  };

  return (
    <Card className="p-0">
      {/* Filters */}
      <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-4 md:grid-cols-4 xl:grid-cols-8 dark:border-slate-800">
        <div className="relative col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <PlainInput placeholder="Search title, notes, category…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" aria-label="Search transactions" />
        </div>
        {!fixedType && (
          <PlainSelect value={type} onChange={(e) => { setType(e.target.value as '' | TxType); setCat(''); }} aria-label="Filter by type">
            <option value="">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </PlainSelect>
        )}
        <PlainSelect value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="">{fixedType === 'income' ? 'All sources' : 'All categories'}</option>
          {catOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </PlainSelect>
        <PlainSelect value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Filter by payment method">
          <option value="">All methods</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </PlainSelect>
        {!hideAccountFilter && (
          <PlainSelect value={account} onChange={(e) => setAccount(e.target.value as '' | PaidFrom)} aria-label="Filter by account">
            <option value="">Budget + Income</option>
            <option value="budget">Budget only</option>
            <option value="income">Income only</option>
          </PlainSelect>
        )}
        <PlainInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" title="From date" />
        <PlainInput type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" title="To date" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500 dark:text-slate-400">
          <span>{rows.length} transaction{rows.length === 1 ? '' : 's'}</span>
          {fixedType !== 'expense' && totalIn > 0 && <span className="text-emerald-600 dark:text-emerald-400">In: {formatPKR(totalIn)}</span>}
          {fixedType !== 'income' && totalOut > 0 && <span className="text-red-600 dark:text-red-400">Out: {formatPKR(totalOut)}</span>}
          {filtered && (
            <button onClick={clear} className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400">
              <X className="h-3 w-3" /> Clear filters
            </button>
          )}
        </div>
        <PlainSelect value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="w-auto py-1.5" aria-label="Sort">
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="amount-desc">Amount: high to low</option>
          <option value="amount-asc">Amount: low to high</option>
        </PlainSelect>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={filtered ? 'No matching transactions' : 'Nothing recorded yet'}
          message={filtered ? 'Try changing or clearing the filters.' : 'Transactions you add will appear here.'}
          action={!filtered ? emptyAction : undefined}
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/60 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/30">
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  {!fixedType && <th className="px-4 py-2.5 font-medium">Type</th>}
                  <th className="px-4 py-2.5 font-medium">Account</th>
                  <th className="px-4 py-2.5 font-medium">{fixedType === 'income' ? 'Source' : 'Category'}</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                  <th className="px-4 py-2.5 font-medium">Method</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                  <th className="w-24 px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => {
                  const c = categoryById(t.categoryId);
                  return (
                    <tr key={t.id} className="group border-b border-slate-100 last:border-0 hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{t.title}</span>
                          {t.recurringId && <Repeat className="h-3.5 w-3.5 text-slate-400" aria-label="Recurring" />}
                          {t.isSample && <Badge tone="violet">Sample</Badge>}
                        </div>
                        {t.notes && <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">{t.notes}</p>}
                      </td>
                      {!fixedType && (
                        <td className="px-4 py-3">
                          <Badge tone={t.type === 'income' ? 'green' : 'red'}>{t.type === 'income' ? 'Income' : 'Expense'}</Badge>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <AccountBadge t={t} />
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: c?.color }} />
                          {c?.name ?? 'Unknown'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-400">{formatDate(t.date)}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{t.paymentMethod}</td>
                      <td className={cn('whitespace-nowrap px-4 py-3 text-right font-semibold', t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : '')}>
                        {t.type === 'income' ? '+' : '-'}
                        {formatPKR(t.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1 opacity-60 group-hover:opacity-100">
                          <IconButton icon={Pencil} label={`Edit ${t.title}`} onClick={() => setEditing(t)} />
                          <IconButton icon={Trash2} label={`Delete ${t.title}`} onClick={() => setDeleting(t)} className="hover:text-red-600" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile list */}
          <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {rows.map((t) => {
              const c = categoryById(t.categoryId);
              return (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <div className={cn('rounded-xl p-2', t.type === 'income' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950' : 'bg-red-50 text-red-600 dark:bg-red-950')}>
                    {t.type === 'income' ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-medium">
                      {t.title} <AccountBadge t={t} /> {t.isSample && <Badge tone="violet">Sample</Badge>}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {c?.name} · {formatDate(t.date)} · {t.paymentMethod}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn('text-sm font-semibold', t.type === 'income' && 'text-emerald-600 dark:text-emerald-400')}>
                      {t.type === 'income' ? '+' : '-'}
                      {formatPKR(t.amount)}
                    </p>
                    <div className="flex justify-end">
                      <IconButton icon={Pencil} label={`Edit ${t.title}`} onClick={() => setEditing(t)} className="p-1.5" />
                      <IconButton icon={Trash2} label={`Delete ${t.title}`} onClick={() => setDeleting(t)} className="p-1.5" />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <TransactionForm open={!!editing} editing={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        title="Delete transaction?"
        message={
          deleting && (
            <>
              <strong>{deleting.title}</strong> ({formatPKR(deleting.amount)} on {formatDate(deleting.date)}) will be permanently deleted. This cannot be undone.
            </>
          )
        }
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await deleteTransaction(deleting.id);
          setDeleting(null);
        }}
      />
    </Card>
  );
}
