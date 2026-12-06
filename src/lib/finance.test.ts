// Unit tests for the money maths. Run with:  npm test
import { describe, expect, it } from 'vitest';
import type { AppData, Category, MonthlyBudget, RecurringRule, Transaction } from '../types';
import { budgetAlerts, budgetLevel, categoryBudgetLines, dailySeries, monthSummary, monthlySeries, pctChange, weeklySeries } from './calculations';
import { addMonths, daysInMonth, formatPKR, monthRange, sumAmounts } from './format';
import { generateDue } from './recurring';
import { generateInsights } from './insights';
import { buildMonthlyReport } from './report';
import { csvCell } from './exporters';
import { validateBackup, validateTransaction } from './validation';
import { LocalRepository } from '../data/localRepository';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const cat = (n: number, name: string, kind: Category['kind']): Category => ({ id: id(n), name, kind, color: '#10b981', isDefault: true, createdAt: '' });
const FOOD = cat(1, 'Food & Groceries', 'expense');
const TRANSPORT = cat(2, 'Transportation', 'expense');
const SHOP = cat(3, 'Shopping', 'expense');
const SALARY = cat(10, 'Salary', 'income');

let seq = 100;
const tx = (type: Transaction['type'], amount: number, date: string, c: Category, title = 'x'): Transaction => ({
  id: id(seq++), type, title, amount, categoryId: c.id, date, paymentMethod: 'Cash', notes: '', recurringId: null, isSample: false, createdAt: '', updatedAt: '',
});
const budget = (month: string, total: number, limits: Record<string, number> = {}): MonthlyBudget => ({ id: id(seq++), month, total, categoryLimits: limits, updatedAt: '' });

/** The example from the requirements: budget 50k, income 60k, expenses 32k. */
function example(): AppData {
  return {
    categories: [FOOD, TRANSPORT, SHOP, SALARY],
    transactions: [
      tx('income', 60000, '2026-11-01', SALARY, 'Salary'),
      tx('expense', 20000, '2026-11-03', FOOD, 'Groceries'),
      tx('expense', 8000, '2026-11-10', TRANSPORT, 'Fuel'),
      tx('expense', 4000, '2026-11-20', SHOP, 'Shoes'),
      // October, for comparisons
      tx('income', 50000, '2026-10-01', SALARY),
      tx('expense', 10000, '2026-10-05', FOOD),
      tx('expense', 6000, '2026-10-06', TRANSPORT),
    ],
    budgets: [budget('2026-11', 50000, { [FOOD.id]: 10000, [TRANSPORT.id]: 10000, [SHOP.id]: 5000 })],
    recurring: [],
  };
}

describe('format helpers', () => {
  it('formats PKR', () => {
    expect(formatPKR(12000)).toBe('PKR 12,000');
    expect(formatPKR(1234.5)).toBe('PKR 1,234.5');
    expect(formatPKR(-500)).toBe('-PKR 500');
  });
  it('adds money without float errors', () => {
    expect(sumAmounts([0.1, 0.2])).toBe(0.3);
    expect(sumAmounts([1999.99, 0.01])).toBe(2000);
  });
  it('handles month arithmetic and lengths', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(daysInMonth('2028-02')).toBe(29);
    expect(daysInMonth('2026-02')).toBe(28);
    expect(monthRange('2026-11', '2027-02')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
  });
});

describe('monthSummary', () => {
  const s = monthSummary(example(), '2026-11', '2026-12-06');
  it('matches the requirements example', () => {
    expect(s.budget).toBe(50000);
    expect(s.income).toBe(60000);
    expect(s.expenses).toBe(32000);
    expect(s.remaining).toBe(18000);
    expect(s.savings).toBe(28000);
    expect(s.usagePct).toBe(64);
  });
  it('ranks categories and finds the highest expense', () => {
    expect(s.byCategory.map((c) => c.name)).toEqual(['Food & Groceries', 'Transportation', 'Shopping']);
    expect(s.byCategory[0].share).toBeCloseTo(62.5);
    expect(s.highestExpense?.title).toBe('Groceries');
  });
  it('uses all days for a past month and elapsed days for the current month', () => {
    expect(s.daysCounted).toBe(30);
    expect(s.avgDailySpending).toBeCloseTo(1066.67, 2);
    const cur = monthSummary(example(), '2026-12', '2026-12-06');
    expect(cur.daysCounted).toBe(6);
  });
  it('reports no budget and no savings rate safely', () => {
    const empty = monthSummary(example(), '2026-09', '2026-12-06');
    expect(empty.hasBudget).toBe(false);
    expect(empty.usagePct).toBeNull();
    expect(empty.savingsRate).toBeNull();
    expect(empty.expenses).toBe(0);
  });
});

describe('budgets & alerts', () => {
  it('maps percentages to alert levels', () => {
    expect(budgetLevel(null)).toBe('none');
    expect(budgetLevel(74.9)).toBe('ok');
    expect(budgetLevel(75)).toBe('warning');
    expect(budgetLevel(90)).toBe('critical');
    expect(budgetLevel(100)).toBe('exceeded');
    expect(budgetLevel(150)).toBe('exceeded');
  });
  it('computes category spent/remaining and alerts', () => {
    const lines = categoryBudgetLines(example(), '2026-11');
    const food = lines.find((l) => l.category.id === FOOD.id)!;
    expect(food.spent).toBe(20000);
    expect(food.remaining).toBe(-10000);
    expect(food.level).toBe('exceeded');
    const transport = lines.find((l) => l.category.id === TRANSPORT.id)!;
    expect(transport.level).toBe('warning'); // 80%
    const shop = lines.find((l) => l.category.id === SHOP.id)!;
    expect(shop.level).toBe('warning'); // 4000 / 5000 = 80%
    const alerts = budgetAlerts(example(), '2026-11');
    expect(alerts[0].level).toBe('exceeded');
    expect(alerts.map((a) => a.message)).toContain('Food & Groceries: budget exceeded (200%).');
  });
});

describe('series', () => {
  const d = example();
  it('monthly series ends at the selected month', () => {
    const s = monthlySeries(d, '2026-11', 3);
    expect(s.map((p) => p.month)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(s[2]).toMatchObject({ income: 60000, expenses: 32000, savings: 28000 });
  });
  it('daily and weekly totals add up to monthly expenses', () => {
    expect(sumAmounts(dailySeries(d, '2026-11').map((x) => x.amount))).toBe(32000);
    const weeks = weeklySeries(d, '2026-11');
    expect(weeks).toHaveLength(5);
    expect(sumAmounts(weeks.map((x) => x.amount))).toBe(32000);
  });
  it('percent change is null without a baseline', () => {
    expect(pctChange(10, 0)).toBeNull();
    expect(pctChange(150, 100)).toBe(50);
  });
});

describe('recurring rules', () => {
  const rule: RecurringRule = {
    id: id(900), type: 'expense', title: 'Rent', amount: 12000, categoryId: FOOD.id, paymentMethod: 'Bank', notes: '', dayOfMonth: 31,
    startMonth: '2026-09', endMonth: null, active: true, generatedMonths: [], createdAt: '',
  };
  it('creates due months only, clamping the day to month length', () => {
    const { newTransactions, updatedRules } = generateDue([rule], [], '2026-12-06');
    expect(newTransactions.map((t) => t.date)).toEqual(['2026-09-30', '2026-10-31', '2026-11-30']); // Dec 31 not due yet
    expect(updatedRules[0].generatedMonths).toEqual(['2026-09', '2026-10', '2026-11']);
  });
  it('does not regenerate months already done (even if the transaction was deleted)', () => {
    const r2 = { ...rule, generatedMonths: ['2026-09', '2026-10', '2026-11'] };
    expect(generateDue([r2], [], '2026-12-06').newTransactions).toHaveLength(0);
  });
  it('skips months that already have a transaction from the rule', () => {
    const existing = { ...tx('expense', 12000, '2026-09-30', FOOD), recurringId: rule.id };
    const { newTransactions } = generateDue([rule], [existing], '2026-12-06');
    expect(newTransactions.map((t) => t.date)).toEqual(['2026-10-31', '2026-11-30']);
  });
  it('respects end month and paused rules', () => {
    expect(generateDue([{ ...rule, endMonth: '2026-09' }], [], '2026-12-06').newTransactions).toHaveLength(1);
    expect(generateDue([{ ...rule, active: false }], [], '2026-12-06').newTransactions).toHaveLength(0);
  });
});

describe('insights & report', () => {
  it('generates insights only from real numbers', () => {
    const ins = generateInsights(example(), '2026-11', '2026-12-06');
    const text = ins.map((i) => i.message).join('\n');
    expect(text).toContain('You have spent 64% of your monthly budget');
    expect(text).toContain('You have saved 47% of your income');
    expect(text).toContain('Food & Groceries is your highest expense');
    expect(text).toContain('Transportation is your second-highest expense');
    expect(text).toContain('Total spending is 100% higher than October 2026');
  });
  it('says so when there is no data', () => {
    const ins = generateInsights(example(), '2026-05', '2026-12-06');
    expect(ins).toHaveLength(1);
    expect(ins[0].id).toBe('empty');
  });
  it('builds a monthly report with comparisons', () => {
    const r = buildMonthlyReport(example(), '2026-11', '2026-12-06');
    expect(r.topCategory?.name).toBe('Food & Groceries');
    expect(r.changes.expenses).toBe(100);
    expect(r.changes.income).toBe(20);
    expect(r.overview[0]).toContain('PKR 60,000');
    expect(r.isPartial).toBe(false);
  });
});

describe('validation & security helpers', () => {
  const base = { type: 'expense' as const, title: 'Tea', amount: 50, categoryId: FOOD.id, date: '2026-12-01', paymentMethod: 'Cash' as const, notes: '' };
  it('accepts valid input and rejects bad input', () => {
    expect(validateTransaction(base, [FOOD, SALARY])).toEqual({});
    const e = validateTransaction({ ...base, title: ' ', amount: -5, categoryId: SALARY.id, date: '2026-02-30' }, [FOOD, SALARY]);
    expect(Object.keys(e).sort()).toEqual(['amount', 'categoryId', 'date', 'title']);
    expect(validateTransaction({ ...base, amount: 1.234 }, [FOOD]).amount).toBeDefined();
  });
  it('neutralises spreadsheet formulas in CSV', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell('-135.0%')).toBe('-135.0%');
    expect(csvCell('-cmd|calc')).toBe("'-cmd|calc");
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell(-500)).toBe('-500');
  });
  it('validates backups', () => {
    const d = example();
    const ok = validateBackup({ app: 'fintrack', version: 1, data: d });
    expect(ok.transactions).toHaveLength(d.transactions.length);
    expect(() => validateBackup({ app: 'other', data: d })).toThrow(/not exported/);
    const broken = { ...d, transactions: [{ ...d.transactions[0], amount: 'lots' }] };
    expect(() => validateBackup({ app: 'fintrack', data: broken })).toThrow(/transaction #1/);
  });
});

describe('LocalRepository', () => {
  class MemStorage {
    m = new Map<string, string>();
    getItem(k: string) { return this.m.get(k) ?? null; }
    setItem(k: string, v: string) { this.m.set(k, v); }
    removeItem(k: string) { this.m.delete(k); }
  }
  it('performs CRUD and keeps users separate', async () => {
    const store = new MemStorage() as unknown as Storage;
    const a = new LocalRepository('user-a', store);
    const b = new LocalRepository('user-b', store);
    const t = tx('expense', 100, '2026-12-01', FOOD);
    await a.saveCategories([FOOD]);
    await a.saveTransactions([t]);
    expect((await a.load()).transactions).toHaveLength(1);
    expect((await b.load()).transactions).toHaveLength(0);
    await a.saveTransactions([{ ...t, amount: 250 }]);
    expect((await a.load()).transactions[0].amount).toBe(250);
    await a.saveBudget(budget('2026-12', 1000));
    await a.saveBudget(budget('2026-12', 2000)); // same month replaces
    expect((await a.load()).budgets.map((x) => x.total)).toEqual([2000]);
    await a.deleteTransactions([t.id]);
    expect((await a.load()).transactions).toHaveLength(0);
  });
});

describe('budget account vs income account', () => {
  // Budget 50,000 · income 60,000 · 20,000 food from BUDGET · 15,000 rent from INCOME
  const d: AppData = {
    categories: [FOOD, TRANSPORT, SHOP, SALARY],
    transactions: [
      tx('income', 60000, '2026-11-01', SALARY),
      { ...tx('expense', 20000, '2026-11-03', FOOD), paidFrom: 'budget' },
      { ...tx('expense', 15000, '2026-11-04', TRANSPORT), paidFrom: 'income' },
      tx('expense', 5000, '2026-11-05', SHOP), // old record without paidFrom = budget
    ],
    budgets: [budget('2026-11', 50000, { [TRANSPORT.id]: 10000 })],
    recurring: [],
  };
  const s = monthSummary(d, '2026-11', '2026-12-06');

  it('keeps the two calculations separate', () => {
    expect(s.budgetExpenses).toBe(25000);
    expect(s.incomeExpenses).toBe(15000);
    expect(s.remaining).toBe(25000); // 50,000 - 25,000 (income expenses not counted)
    expect(s.usagePct).toBe(50);
    expect(s.incomeRemaining).toBe(45000); // 60,000 - 15,000
    expect(s.incomeUsedPct).toBe(25);
  });
  it('overall totals still include everything', () => {
    expect(s.expenses).toBe(40000);
    expect(s.savings).toBe(20000);
  });
  it('category limits ignore expenses paid from income', () => {
    const t = categoryBudgetLines(d, '2026-11').find((l) => l.category.id === TRANSPORT.id)!;
    expect(t.spent).toBe(0);
    expect(t.level).toBe('ok');
  });
  it('recurring rules carry the account to generated transactions', () => {
    const rule: RecurringRule = {
      id: id(901), type: 'expense', title: 'Internet', amount: 2000, categoryId: FOOD.id, paymentMethod: 'Bank', notes: '', dayOfMonth: 1,
      startMonth: '2026-12', endMonth: null, active: true, generatedMonths: [], createdAt: '', paidFrom: 'income',
    };
    expect(generateDue([rule], [], '2026-12-06').newTransactions[0].paidFrom).toBe('income');
  });
  it('backups keep the account and default old expenses to budget', () => {
    const restored = validateBackup({ app: 'fintrack', data: d });
    expect(restored.transactions.map((t) => t.paidFrom)).toEqual([undefined, 'budget', 'income', 'budget']);
  });
});
