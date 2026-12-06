// Recurring transactions: rules that create an income or expense every month
// (e.g. hostel rent on the 1st). Due transactions are created when the app
// opens; you can still edit or delete each created transaction normally.
import { useEffect, useState, type FormEvent } from 'react';
import { Pause, Pencil, Play, Plus, Repeat, Trash2 } from 'lucide-react';
import { useData, type RecurringInput } from '../context/DataContext';
import { PAID_FROM_LABEL, PAYMENT_METHODS, type PaidFrom, type PaymentMethod, type RecurringRule, type TxType } from '../types';
import { addMonths, currentMonth, formatMonth, formatPKR, todayString } from '../lib/format';
import { dueDate } from '../lib/recurring';
import { validateAmount } from '../lib/validation';
import { Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Input, Modal, PageHeader, Select, Textarea, cn } from '../components/ui';

function nextDate(r: RecurringRule): string | null {
  if (!r.active) return null;
  const today = todayString();
  let m = r.startMonth > currentMonth() ? r.startMonth : currentMonth();
  for (let i = 0; i < 24; i++, m = addMonths(m, 1)) {
    if (r.endMonth && m > r.endMonth) return null;
    const d = dueDate(r, m);
    if (d > today && !r.generatedMonths.includes(m)) return d;
  }
  return null;
}

function RuleForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: RecurringRule | null }) {
  const { categoriesOf, saveRecurring } = useData();
  const [type, setType] = useState<TxType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [day, setDay] = useState('1');
  const [startMonth, setStartMonth] = useState(currentMonth());
  const [endMonth, setEndMonth] = useState('');
  const [notes, setNotes] = useState('');
  const [paidFrom, setPaidFrom] = useState<PaidFrom>('budget');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setType(editing?.type ?? 'expense');
    setTitle(editing?.title ?? '');
    setAmount(editing ? String(editing.amount) : '');
    setCategoryId(editing?.categoryId ?? '');
    setPaymentMethod(editing?.paymentMethod ?? 'Cash');
    setDay(String(editing?.dayOfMonth ?? 1));
    setStartMonth(editing?.startMonth ?? currentMonth());
    setEndMonth(editing?.endMonth ?? '');
    setNotes(editing?.notes ?? '');
    setPaidFrom(editing?.paidFrom ?? 'budget');
  }, [open, editing]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const amt = Number(amount);
    const d = Number(day);
    if (!title.trim()) return setError('Title is required.');
    const aErr = amount.trim() === '' ? 'Enter an amount.' : validateAmount(amt);
    if (aErr) return setError(aErr);
    if (!categoryId) return setError('Choose a category.');
    if (!Number.isInteger(d) || d < 1 || d > 31) return setError('Day must be between 1 and 31.');
    if (!startMonth) return setError('Choose a start month.');
    const input: RecurringInput = {
      type, title, amount: amt, categoryId, paymentMethod, notes: notes.trim(), dayOfMonth: d, startMonth,
      endMonth: endMonth || null, active: editing?.active ?? true, paidFrom: type === 'expense' ? paidFrom : undefined,
    };
    if (await saveRecurring(input, editing?.id)) onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit recurring rule' : 'New recurring rule'}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {(['expense', 'income'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setType(t);
                setCategoryId('');
              }}
              className={cn('rounded-md py-1.5 text-sm font-medium capitalize', type === t ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-500')}
            >
              {t}
            </button>
          ))}
        </div>
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Hostel rent" maxLength={100} />
        {type === 'expense' && (
          <Select label="Paid from" value={paidFrom} onChange={(e) => setPaidFrom(e.target.value as PaidFrom)}>
            <option value="budget">Budget (counts against monthly budget)</option>
            <option value="income">Income (paid directly from income)</option>
          </Select>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Input label="Amount (PKR)" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Input label="Day of month" type="number" min="1" max="31" value={day} onChange={(e) => setDay(e.target.value)} hint="31 = last day in shorter months" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Select label={type === 'income' ? 'Source' : 'Category'} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Select…</option>
            {categoriesOf(type).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select label="Payment method" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Start month" type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} />
          <Input label="End month (optional)" type="month" value={endMonth} onChange={(e) => setEndMonth(e.target.value)} />
        </div>
        <Textarea label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
        <p className="text-xs text-slate-500">
          Transactions are created automatically once their date arrives (including any past months from the start month). Deleting one created transaction won't bring it back.
        </p>
        {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editing ? 'Save changes' : 'Create rule'}</Button>
        </div>
      </form>
    </Modal>
  );
}

export default function RecurringPage() {
  const { data, categoryById, saveRecurring, deleteRecurring } = useData();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringRule | null>(null);
  const [deleting, setDeleting] = useState<RecurringRule | null>(null);
  const rules = [...data.recurring].sort((a, b) => a.title.localeCompare(b.title));

  const toggle = (r: RecurringRule) => {
    const { id, createdAt: _c, generatedMonths: _g, ...rest } = r;
    void _c;
    void _g;
    return saveRecurring({ ...rest, active: !r.active }, id);
  };

  return (
    <>
      <PageHeader
        title="Recurring"
        subtitle="Rent, salary, bills and other amounts that repeat every month."
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            New rule
          </Button>
        }
      />
      <Card className="p-0">
        {rules.length === 0 ? (
          <EmptyState icon={Repeat} title="No recurring rules" message="Create a rule for things like hostel rent or your monthly allowance, and they'll be recorded automatically each month." />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {rules.map((r) => {
              const c = categoryById(r.categoryId);
              const next = nextDate(r);
              return (
                <li key={r.id} className={cn('flex flex-wrap items-center gap-3 px-5 py-4', !r.active && 'opacity-60')}>
                  <div className={cn('rounded-xl p-2.5', r.type === 'income' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950' : 'bg-red-50 text-red-600 dark:bg-red-950')}>
                    <Repeat className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {r.title}
                      <Badge tone={r.type === 'income' ? 'green' : 'red'}>{r.type}</Badge>
                      {r.type === 'expense' && <Badge tone={r.paidFrom === 'income' ? 'green' : 'blue'}>{PAID_FROM_LABEL[r.paidFrom ?? 'budget']}</Badge>}
                      {!r.active && <Badge>Paused</Badge>}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {c?.name} · {r.paymentMethod} · day {r.dayOfMonth} · from {formatMonth(r.startMonth, 'short')}
                      {r.endMonth ? ` to ${formatMonth(r.endMonth, 'short')}` : ''} · {r.generatedMonths.length} created
                      {next ? ` · next ${next}` : ''}
                    </p>
                  </div>
                  <p className="font-semibold">{formatPKR(r.amount)}</p>
                  <div className="flex">
                    <IconButton icon={r.active ? Pause : Play} label={r.active ? 'Pause' : 'Resume'} onClick={() => toggle(r)} />
                    <IconButton
                      icon={Pencil}
                      label="Edit"
                      onClick={() => {
                        setEditing(r);
                        setFormOpen(true);
                      }}
                    />
                    <IconButton icon={Trash2} label="Delete" className="hover:text-red-600" onClick={() => setDeleting(r)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <RuleForm open={formOpen} editing={editing} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        open={!!deleting}
        title="Delete recurring rule?"
        message={deleting && <>No new transactions will be created for <strong>{deleting.title}</strong>. Transactions it already created are kept.</>}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await deleteRecurring(deleting.id);
          setDeleting(null);
        }}
      />
    </>
  );
}
