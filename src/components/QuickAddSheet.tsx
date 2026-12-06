// Opened by the big "+" button on phones: pick what to add, then the form opens.
import { useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, ChevronRight, Wallet, type LucideIcon } from 'lucide-react';
import type { PaidFrom, TxType } from '../types';
import { Modal, cn } from './ui';
import { TransactionForm } from './TransactionForm';

interface Choice {
  type: TxType;
  paidFrom?: PaidFrom;
  title: string;
  text: string;
  icon: LucideIcon;
  tone: string;
}

const CHOICES: Choice[] = [
  {
    type: 'expense', paidFrom: 'budget', title: 'Expense from budget', icon: ArrowDownCircle,
    text: 'Everyday spending: food, transport, shopping… Counts against your monthly budget.',
    tone: 'from-rose-500 to-red-600 shadow-red-500/30',
  },
  {
    type: 'expense', paidFrom: 'income', title: 'Expense from income', icon: Wallet,
    text: 'Paid straight from money you received (e.g. rent from salary). Not counted in the budget.',
    tone: 'from-sky-500 to-blue-600 shadow-blue-500/30',
  },
  {
    type: 'income', title: 'Income', icon: ArrowUpCircle,
    text: 'Money you received: salary, allowance, freelancing, business…',
    tone: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
  },
];

export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form, setForm] = useState<Choice | null>(null);

  return (
    <>
      <Modal open={open} onClose={onClose} title="What do you want to add?">
        <div className="stagger space-y-3">
          {CHOICES.map((c) => (
            <button
              key={c.title}
              onClick={() => {
                onClose();
                setForm(c);
              }}
              className="lift flex w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900"
            >
              <span className={cn('rounded-2xl bg-gradient-to-br p-3 text-white shadow-md', c.tone)}>
                <c.icon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{c.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{c.text}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
            </button>
          ))}
        </div>
      </Modal>
      <TransactionForm open={form !== null} type={form?.type} defaultPaidFrom={form?.paidFrom ?? 'budget'} onClose={() => setForm(null)} />
    </>
  );
}
