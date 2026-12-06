// DataContext holds the signed-in user's finances in memory and exposes
// actions (add expense, set budget, ...). Every action first saves through
// the Repository; only when the save succeeds is the screen updated. So what
// you see is always what is actually stored.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppData, Category, CategoryKind, MonthlyBudget, RecurringRule, Transaction, TransactionInput } from '../types';
import type { Repository } from '../data/repository';
import { emptyData } from '../data/repository';
import { LocalRepository } from '../data/localRepository';
import { SupabaseRepository, supabase } from '../data/supabaseRepository';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { defaultCategories, newId, nowIso, pickColor } from '../lib/defaults';
import { currentMonth } from '../lib/format';
import { generateDue } from '../lib/recurring';
import { hasErrors, validateCategoryName, validateTransaction } from '../lib/validation';
import { buildSampleTransactions } from '../lib/sampleData';

export type RecurringInput = Omit<RecurringRule, 'id' | 'createdAt' | 'generatedMonths'>;

interface DataCtx {
  data: AppData;
  loading: boolean;
  loadError: string | null;
  reload: () => void;
  /** Month selected in the month switcher, "YYYY-MM". Shared by all pages. */
  month: string;
  setMonth: (m: string) => void;
  categoriesOf: (kind: CategoryKind) => Category[];
  categoryById: (id: string) => Category | undefined;

  addTransaction: (input: TransactionInput) => Promise<boolean>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<boolean>;
  deleteTransaction: (id: string) => Promise<boolean>;

  addCategory: (name: string, kind: CategoryKind) => Promise<Category | null>;
  renameCategory: (id: string, name: string, color?: string) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;

  saveBudget: (month: string, total: number, limits: Record<string, number>) => Promise<boolean>;
  resetBudget: (month: string) => Promise<boolean>;

  saveRecurring: (input: RecurringInput, id?: string) => Promise<boolean>;
  deleteRecurring: (id: string) => Promise<boolean>;

  restoreBackup: (d: AppData) => Promise<boolean>;
  loadSampleData: () => Promise<boolean>;
  removeSampleData: () => Promise<boolean>;
  deleteAllData: () => Promise<boolean>;
}

const Ctx = createContext<DataCtx | null>(null);

// Startup work that must run only ONCE at a time per user: if two callers
// start at the same moment (React StrictMode in development runs effects
// twice; two tabs can also open together) they share the same promise, so
// default categories and recurring transactions are never created twice.
const inFlight = new Map<string, Promise<{ data: AppData; created: number }>>();

function initialize(userId: string, repo: Repository) {
  const running = inFlight.get(userId);
  if (running) return running;
  const p = (async () => {
    const d = await repo.load();
    // 1. New user: create the default categories.
    if (d.categories.length === 0) {
      const defaults = defaultCategories();
      await repo.saveCategories(defaults);
      d.categories = defaults;
    }
    // 2. Create recurring transactions whose date has arrived.
    const { newTransactions, updatedRules } = generateDue(d.recurring, d.transactions);
    if (newTransactions.length || updatedRules.length) {
      await repo.saveTransactions(newTransactions);
      await repo.saveRecurring(updatedRules);
      d.transactions = [...d.transactions, ...newTransactions];
      d.recurring = d.recurring.map((r) => updatedRules.find((u) => u.id === r.id) ?? r);
    }
    return { data: d, created: newTransactions.length };
  })().finally(() => inFlight.delete(userId));
  inFlight.set(userId, p);
  return p;
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<AppData>(emptyData());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [month, setMonth] = useState(currentMonth());
  const [reloadKey, setReloadKey] = useState(0);

  const repo: Repository | null = useMemo(() => {
    if (!user) return null;
    return supabase ? new SupabaseRepository(supabase, user.id) : new LocalRepository(user.id);
  }, [user]);

  // Initial load (see initialize() below).
  useEffect(() => {
    if (!repo || !user) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    initialize(user.id, repo)
      .then(({ data: d, created }) => {
        if (cancelled) return;
        setData(d);
        if (created) toast.success(`${created} recurring transaction(s) added automatically.`);
      })
      .catch((e) => !cancelled && setLoadError(errMsg(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [repo, user, reloadKey, toast]);

  /** Runs a save; shows a toast on success or failure. */
  const run = useCallback(
    async (fn: () => Promise<void>, success?: string): Promise<boolean> => {
      if (!repo) return false;
      try {
        await fn();
        if (success) toast.success(success);
        return true;
      } catch (e) {
        toast.error(errMsg(e));
        return false;
      }
    },
    [repo, toast],
  );

  const value: DataCtx = {
    data,
    loading,
    loadError,
    reload: () => setReloadKey((k) => k + 1),
    month,
    setMonth,
    categoriesOf: (kind) => data.categories.filter((c) => c.kind === kind).sort((a, b) => a.name.localeCompare(b.name)),
    categoryById: (id) => data.categories.find((c) => c.id === id),

    addTransaction: (input) =>
      run(async () => {
        const errs = validateTransaction(input, data.categories);
        if (hasErrors(errs)) throw new Error(Object.values(errs)[0]);
        const ts = nowIso();
        const t: Transaction = {
          ...input, title: input.title.trim(), notes: input.notes.trim(), id: newId(), recurringId: null, isSample: false,
          paidFrom: input.type === 'expense' ? (input.paidFrom ?? 'budget') : undefined,
          createdAt: ts, updatedAt: ts,
        };
        await repo!.saveTransactions([t]);
        setData((d) => ({ ...d, transactions: [...d.transactions, t] }));
      }, input.type === 'income' ? 'Income added.' : input.paidFrom === 'income' ? 'Expense added (paid from income).' : 'Expense added (paid from budget).'),

    updateTransaction: (id, input) =>
      run(async () => {
        const existing = data.transactions.find((t) => t.id === id);
        if (!existing) throw new Error('That transaction no longer exists.');
        const errs = validateTransaction(input, data.categories);
        if (hasErrors(errs)) throw new Error(Object.values(errs)[0]);
        const t: Transaction = {
          ...existing, ...input, title: input.title.trim(), notes: input.notes.trim(), updatedAt: nowIso(),
          paidFrom: input.type === 'expense' ? (input.paidFrom ?? 'budget') : undefined,
        };
        await repo!.saveTransactions([t]);
        setData((d) => ({ ...d, transactions: d.transactions.map((x) => (x.id === id ? t : x)) }));
      }, 'Changes saved.'),

    deleteTransaction: (id) =>
      run(async () => {
        await repo!.deleteTransactions([id]);
        setData((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) }));
      }, 'Transaction deleted.'),

    addCategory: async (name, kind) => {
      let created: Category | null = null;
      const ok = await run(async () => {
        const err = validateCategoryName(name, kind, data.categories);
        if (err) throw new Error(err);
        created = { id: newId(), name: name.trim(), kind, color: pickColor(data.categories), isDefault: false, createdAt: nowIso() };
        await repo!.saveCategory(created);
        setData((d) => ({ ...d, categories: [...d.categories, created!] }));
      }, kind === 'income' ? 'Income source added.' : 'Category added.');
      return ok ? created : null;
    },

    renameCategory: (id, name, color) =>
      run(async () => {
        const c = data.categories.find((x) => x.id === id);
        if (!c) throw new Error('Category not found.');
        const err = validateCategoryName(name, c.kind, data.categories, id);
        if (err) throw new Error(err);
        const updated = { ...c, name: name.trim(), color: color ?? c.color };
        await repo!.saveCategory(updated);
        setData((d) => ({ ...d, categories: d.categories.map((x) => (x.id === id ? updated : x)) }));
      }, 'Saved.'),

    deleteCategory: (id) =>
      run(async () => {
        const used = data.transactions.filter((t) => t.categoryId === id).length;
        const rules = data.recurring.filter((r) => r.categoryId === id).length;
        if (used || rules) {
          throw new Error(
            `Can't delete: used by ${used} transaction(s)${rules ? ` and ${rules} recurring rule(s)` : ''}. Move or delete those first, or rename the category instead.`,
          );
        }
        // Remove its limits from budgets too.
        const touched = data.budgets.filter((b) => id in b.categoryLimits);
        const cleaned = touched.map((b) => {
          const rest = Object.fromEntries(Object.entries(b.categoryLimits).filter(([k]) => k !== id));
          return { ...b, categoryLimits: rest, updatedAt: nowIso() };
        });
        for (const b of cleaned) await repo!.saveBudget(b);
        await repo!.deleteCategory(id);
        setData((d) => ({
          ...d,
          categories: d.categories.filter((c) => c.id !== id),
          budgets: d.budgets.map((b) => cleaned.find((x) => x.id === b.id) ?? b),
        }));
      }, 'Deleted.'),

    saveBudget: (m, total, limits) =>
      run(async () => {
        if (!Number.isFinite(total) || total < 0) throw new Error('Budget cannot be negative.');
        const clean: Record<string, number> = {};
        for (const [k, v] of Object.entries(limits)) {
          if (!Number.isFinite(v) || v < 0) throw new Error('Category budgets cannot be negative.');
          if (v > 0) clean[k] = Math.round(v * 100) / 100;
        }
        const existing = data.budgets.find((b) => b.month === m);
        const b: MonthlyBudget = { id: existing?.id ?? newId(), month: m, total: Math.round(total * 100) / 100, categoryLimits: clean, updatedAt: nowIso() };
        await repo!.saveBudget(b);
        setData((d) => ({ ...d, budgets: [...d.budgets.filter((x) => x.month !== m), b] }));
      }, 'Budget saved.'),

    resetBudget: (m) =>
      run(async () => {
        const existing = data.budgets.find((b) => b.month === m);
        if (!existing) return;
        await repo!.deleteBudget(existing.id);
        setData((d) => ({ ...d, budgets: d.budgets.filter((b) => b.id !== existing.id) }));
      }, 'Budget reset. Your transactions were not changed.'),

    saveRecurring: (input, id) =>
      run(async () => {
        if (!input.title.trim()) throw new Error('Title is required.');
        if (!(input.amount > 0)) throw new Error('Amount must be greater than 0.');
        const cat = data.categories.find((c) => c.id === input.categoryId);
        if (!cat || cat.kind !== input.type) throw new Error('Choose a valid category.');
        if (input.endMonth && input.endMonth < input.startMonth) throw new Error('End month must be after start month.');
        const existing = id ? data.recurring.find((r) => r.id === id) : undefined;
        const rule: RecurringRule = {
          ...input,
          title: input.title.trim(),
          id: existing?.id ?? newId(),
          createdAt: existing?.createdAt ?? nowIso(),
          generatedMonths: existing?.generatedMonths ?? [],
        };
        await repo!.saveRecurring([rule]);
        // Create anything already due right away.
        const allTx = data.transactions;
        const { newTransactions, updatedRules } = generateDue([rule], allTx);
        if (newTransactions.length || updatedRules.length) {
          await repo!.saveTransactions(newTransactions);
          await repo!.saveRecurring(updatedRules);
        }
        const finalRule = updatedRules[0] ?? rule;
        setData((d) => ({
          ...d,
          recurring: [...d.recurring.filter((r) => r.id !== rule.id), finalRule],
          transactions: [...d.transactions, ...newTransactions],
        }));
        if (newTransactions.length) toast.success(`${newTransactions.length} due transaction(s) created from this rule.`);
      }, 'Recurring rule saved.'),

    deleteRecurring: (id) =>
      run(async () => {
        await repo!.deleteRecurring(id);
        setData((d) => ({
          ...d,
          recurring: d.recurring.filter((r) => r.id !== id),
          transactions: d.transactions.map((t) => (t.recurringId === id ? { ...t, recurringId: null } : t)),
        }));
      }, 'Recurring rule deleted. Transactions it already created were kept.'),

    restoreBackup: (d) =>
      run(async () => {
        await repo!.replaceAll(d);
        setData(d);
      }, 'Backup restored.'),

    loadSampleData: () =>
      run(async () => {
        if (data.transactions.some((t) => t.isSample)) throw new Error('Sample data is already loaded.');
        const sample = buildSampleTransactions(data.categories);
        await repo!.saveTransactions(sample);
        setData((d) => ({ ...d, transactions: [...d.transactions, ...sample] }));
      }, 'Sample data loaded. Remove it any time from Settings.'),

    removeSampleData: () =>
      run(async () => {
        const ids = data.transactions.filter((t) => t.isSample).map((t) => t.id);
        await repo!.deleteTransactions(ids);
        setData((d) => ({ ...d, transactions: d.transactions.filter((t) => !t.isSample) }));
      }, 'Sample data removed.'),

    deleteAllData: () =>
      run(async () => {
        const fresh: AppData = { ...emptyData(), categories: defaultCategories() };
        await repo!.replaceAll(fresh);
        setData(fresh);
      }, 'All data deleted.'),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useData must be used inside DataProvider');
  return c;
}
