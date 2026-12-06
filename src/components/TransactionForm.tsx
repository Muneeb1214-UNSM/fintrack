// The add/edit form for income and expenses (shown in a modal).
import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PAYMENT_METHODS, paidFromOf, type PaidFrom, type PaymentMethod, type Transaction, type TxType } from '../types';
import { currentMonth, todayString } from '../lib/format';
import { hasErrors, validateTransaction, type FieldErrors } from '../lib/validation';
import { Button, Input, Modal, Select, Textarea, cn } from './ui';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Fixed type, or undefined to let the user pick. */
  type?: TxType;
  editing?: Transaction | null;
  /** For new expenses: which account is pre-selected. */
  defaultPaidFrom?: PaidFrom;
}

export function TransactionForm({ open, onClose, type, editing, defaultPaidFrom = 'budget' }: Props) {
  const { categoriesOf, addTransaction, updateTransaction, addCategory, month } = useData();
  const [txType, setTxType] = useState<TxType>(type ?? 'expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState('');
  const [paidFrom, setPaidFrom] = useState<PaidFrom>('budget');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [newCat, setNewCat] = useState<string | null>(null);

  // Reset the form each time it opens.
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setNewCat(null);
    if (editing) {
      setTxType(editing.type);
      setTitle(editing.title);
      setAmount(String(editing.amount));
      setCategoryId(editing.categoryId);
      setDate(editing.date);
      setPaymentMethod(editing.paymentMethod);
      setNotes(editing.notes);
      setPaidFrom(paidFromOf(editing) ?? 'budget');
    } else {
      setTxType(type ?? 'expense');
      setTitle('');
      setAmount('');
      setCategoryId('');
      // Default to today, or the 1st of the month you are viewing.
      setDate(month === currentMonth() ? todayString() : `${month}-01`);
      setPaymentMethod('Cash');
      setNotes('');
      setPaidFrom(defaultPaidFrom);
    }
  }, [open, editing, type, month, defaultPaidFrom]);

  const cats = categoriesOf(txType);
  const isIncome = txType === 'income';

  async function submit(e: FormEvent) {
    e.preventDefault();
    const input = { type: txType, title, amount: Number(amount), categoryId, date, paymentMethod, notes, paidFrom: txType === 'expense' ? paidFrom : undefined };
    if (amount.trim() === '') input.amount = NaN;
    const errs = validateTransaction(input, cats);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setSaving(true);
    const ok = editing ? await updateTransaction(editing.id, input) : await addTransaction(input);
    setSaving(false);
    if (ok) onClose();
  }

  async function createCategory() {
    if (newCat === null) return;
    const c = await addCategory(newCat, txType);
    if (c) {
      setCategoryId(c.id);
      setNewCat(null);
    }
  }

  const label = isIncome ? 'Income' : 'Expense';
  const title_ = editing
    ? `Edit ${label.toLowerCase()}`
    : isIncome
      ? 'Add income'
      : type === 'expense' && defaultPaidFrom === 'income'
        ? 'Add expense paid from income'
        : 'Add expense';
  return (
    <Modal open={open} onClose={onClose} title={title_}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {!type && !editing && (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTxType(t);
                  setCategoryId('');
                }}
                className={cn(
                  'rounded-md py-1.5 text-sm font-medium capitalize transition-colors',
                  txType === t ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-500',
                )}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {!isIncome && (
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Paid from</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Paid from">
              {(
                [
                  ['budget', 'Budget', 'Counts against your monthly budget'],
                  ['income', 'Income', 'Paid directly from your income'],
                ] as const
              ).map(([value, name, hint]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={paidFrom === value}
                  onClick={() => setPaidFrom(value)}
                  className={cn(
                    'rounded-lg border px-3 py-2 text-left transition-colors',
                    paidFrom === value
                      ? value === 'budget'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50'
                        : 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50'
                      : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800',
                  )}
                >
                  <span className="block text-sm font-medium">{name}</span>
                  <span className="block text-xs text-slate-500">{hint}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <Input
          label="Title"
          placeholder={isIncome ? 'e.g. December salary' : 'e.g. Groceries from Imtiaz'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          maxLength={100}
          autoFocus
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Amount (PKR)"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
          />
          <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} error={errors.date} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            {newCat === null ? (
              <Select label={isIncome ? 'Income source' : 'Category'} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} error={errors.categoryId}>
                <option value="">Select…</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            ) : (
              <div className="space-y-1.5">
                <Input
                  label={isIncome ? 'New income source' : 'New category'}
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  maxLength={40}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      createCategory();
                    }
                  }}
                />
                <div className="flex gap-2">
                  <Button type="button" size="sm" onClick={createCategory}>
                    Add
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setNewCat(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            {newCat === null && (
              <button type="button" onClick={() => setNewCat('')} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400">
                <Plus className="h-3 w-3" /> New {isIncome ? 'source' : 'category'}
              </button>
            )}
          </div>
          <Select label="Payment method" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} error={errors.paymentMethod}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </Select>
        </div>

        <Textarea label="Notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} error={errors.notes} maxLength={500} />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : `Add ${label.toLowerCase()}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
