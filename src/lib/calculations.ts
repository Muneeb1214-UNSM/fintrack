// All financial maths lives here, as pure functions (same input -> same
// output, no side effects). That makes them easy to unit-test and means the
// dashboard, budget page, analytics, reports and insights always agree.
//
// Definitions used everywhere:
//   Income            = sum of income transactions in the month
//   Expenses          = sum of expense transactions in the month
//   Savings           = Income - All expenses   (negative = you spent more than you earned)
//
// Every expense is "paid from" either the BUDGET or the INCOME:
//   Budget account:  Remaining budget = Monthly budget - Budget expenses
//                    Budget usage %   = Budget expenses / Monthly budget x 100
//   Income account:  Remaining income = Income - Income expenses
//                    Income used %    = Income expenses / Income x 100

import { paidFromOf, type AppData, type Category, type MonthlyBudget, type Transaction } from '../types';
import { addMonths, daysInMonth, formatMonth, monthOf, sumAmounts, todayString, weekdayOf } from './format';

export interface CategoryTotal {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
  /** Share of the month's total for that type, 0-100. */
  share: number;
}

export interface MonthSummary {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  /** Savings as % of income; null when there is no income. */
  savingsRate: number | null;
  budget: number;
  hasBudget: boolean;
  /** Budget - budget expenses. */
  remaining: number;
  /** Budget expenses as % of budget; null when no budget is set. */
  usagePct: number | null;
  /** Expenses paid from the budget. */
  budgetExpenses: number;
  budgetExpenseCount: number;
  /** Expenses paid from income. */
  incomeExpenses: number;
  incomeExpenseCount: number;
  /** Income - income expenses. */
  incomeRemaining: number;
  /** Income expenses as % of income; null when there is no income. */
  incomeUsedPct: number | null;
  byCategory: CategoryTotal[];
  bySource: CategoryTotal[];
  highestExpense: Transaction | null;
  avgDailySpending: number;
  daysCounted: number;
  expenseCount: number;
  incomeCount: number;
}

export const txInMonth = (txs: Transaction[], month: string) => txs.filter((t) => monthOf(t.date) === month);

export const budgetFor = (budgets: MonthlyBudget[], month: string) => budgets.find((b) => b.month === month);

function totalsBy(txs: Transaction[], categories: Category[]): CategoryTotal[] {
  const map = new Map<string, number[]>();
  for (const t of txs) {
    if (!map.has(t.categoryId)) map.set(t.categoryId, []);
    map.get(t.categoryId)!.push(t.amount);
  }
  const total = sumAmounts(txs.map((t) => t.amount));
  return [...map.entries()]
    .map(([id, amounts]) => {
      const c = categories.find((x) => x.id === id);
      const amount = sumAmounts(amounts);
      return { categoryId: id, name: c?.name ?? 'Unknown', color: c?.color ?? '#64748b', amount, share: total ? (amount / total) * 100 : 0 };
    })
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Number of days used for "average daily spending":
 * past months use all their days, the current month uses days elapsed so far.
 */
export function daysForAverage(month: string, today = todayString()): number {
  const cur = today.slice(0, 7);
  if (month === cur) return Number(today.slice(8, 10));
  return daysInMonth(month);
}

export function monthSummary(data: AppData, month: string, today = todayString()): MonthSummary {
  const txs = txInMonth(data.transactions, month);
  const expensesTx = txs.filter((t) => t.type === 'expense');
  const incomeTx = txs.filter((t) => t.type === 'income');
  const income = sumAmounts(incomeTx.map((t) => t.amount));
  const expenses = sumAmounts(expensesTx.map((t) => t.amount));
  const b = budgetFor(data.budgets, month);
  const budget = b?.total ?? 0;
  const hasBudget = budget > 0;
  const days = daysForAverage(month, today);
  const highestExpense = expensesTx.reduce<Transaction | null>((max, t) => (!max || t.amount > max.amount ? t : max), null);
  const savings = sumAmounts([income, -expenses]);
  const fromBudget = expensesTx.filter((t) => paidFromOf(t) === 'budget');
  const fromIncome = expensesTx.filter((t) => paidFromOf(t) === 'income');
  const budgetExpenses = sumAmounts(fromBudget.map((t) => t.amount));
  const incomeExpenses = sumAmounts(fromIncome.map((t) => t.amount));
  return {
    month,
    income,
    expenses,
    savings,
    savingsRate: income > 0 ? (savings / income) * 100 : null,
    budget,
    hasBudget,
    remaining: sumAmounts([budget, -budgetExpenses]),
    usagePct: hasBudget ? (budgetExpenses / budget) * 100 : null,
    budgetExpenses,
    budgetExpenseCount: fromBudget.length,
    incomeExpenses,
    incomeExpenseCount: fromIncome.length,
    incomeRemaining: sumAmounts([income, -incomeExpenses]),
    incomeUsedPct: income > 0 ? (incomeExpenses / income) * 100 : null,
    byCategory: totalsBy(expensesTx, data.categories),
    bySource: totalsBy(incomeTx, data.categories),
    highestExpense,
    avgDailySpending: days > 0 ? Math.round((expenses / days) * 100) / 100 : 0,
    daysCounted: days,
    expenseCount: expensesTx.length,
    incomeCount: incomeTx.length,
  };
}

// ---------------- Budgets ----------------

export type BudgetLevel = 'none' | 'ok' | 'warning' | 'critical' | 'exceeded';

/** 75% -> warning, 90% -> critical, 100% or more -> exceeded. */
export function budgetLevel(pct: number | null): BudgetLevel {
  if (pct === null) return 'none';
  if (pct >= 100) return 'exceeded';
  if (pct >= 90) return 'critical';
  if (pct >= 75) return 'warning';
  return 'ok';
}

export interface BudgetLine {
  category: Category;
  limit: number;
  spent: number;
  remaining: number;
  pct: number | null;
  level: BudgetLevel;
}

export function categoryBudgetLines(data: AppData, month: string): BudgetLine[] {
  const limits = budgetFor(data.budgets, month)?.categoryLimits ?? {};
  // Only expenses paid from the budget count against category limits.
  const budgetTx = txInMonth(data.transactions, month).filter((t) => paidFromOf(t) === 'budget');
  const spentBy = new Map(totalsBy(budgetTx, data.categories).map((c) => [c.categoryId, c.amount]));
  return data.categories
    .filter((c) => c.kind === 'expense')
    .map((category) => {
      const limit = limits[category.id] ?? 0;
      const spent = spentBy.get(category.id) ?? 0;
      const pct = limit > 0 ? (spent / limit) * 100 : null;
      return { category, limit, spent, remaining: sumAmounts([limit, -spent]), pct, level: budgetLevel(pct) };
    });
}

export interface BudgetAlert {
  level: 'warning' | 'critical' | 'exceeded';
  message: string;
}

export function budgetAlerts(data: AppData, month: string): BudgetAlert[] {
  const out: BudgetAlert[] = [];
  const s = monthSummary(data, month);
  const overall = budgetLevel(s.usagePct);
  if (overall === 'warning' || overall === 'critical' || overall === 'exceeded') {
    const pct = Math.round(s.usagePct!);
    out.push({
      level: overall,
      message:
        overall === 'exceeded'
          ? `Monthly budget ${s.budgetExpenses > s.budget ? 'exceeded' : 'fully used'}: ${pct}% spent.`
          : `You have used ${pct}% of your monthly budget.`,
    });
  }
  for (const l of categoryBudgetLines(data, month)) {
    if (l.level === 'warning' || l.level === 'critical' || l.level === 'exceeded') {
      const pct = Math.round(l.pct!);
      out.push({
        level: l.level,
        message:
          l.level === 'exceeded'
            ? `${l.category.name}: budget ${l.spent > l.limit ? 'exceeded' : 'fully used'} (${pct}%).`
            : `${l.category.name}: ${pct}% of category budget used.`,
      });
    }
  }
  const rank = { exceeded: 0, critical: 1, warning: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

// ---------------- Series for charts ----------------

export interface MonthPoint {
  month: string;
  label: string;
  income: number;
  expenses: number;
  savings: number;
}

/** The `count` months ending at `endMonth` (oldest first). */
export function monthlySeries(data: AppData, endMonth: string, count: number): MonthPoint[] {
  const out: MonthPoint[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const m = addMonths(endMonth, -i);
    const txs = txInMonth(data.transactions, m);
    const income = sumAmounts(txs.filter((t) => t.type === 'income').map((t) => t.amount));
    const expenses = sumAmounts(txs.filter((t) => t.type === 'expense').map((t) => t.amount));
    out.push({ month: m, label: formatMonth(m, 'short'), income, expenses, savings: sumAmounts([income, -expenses]) });
  }
  return out;
}

export function dailySeries(data: AppData, month: string) {
  const days = daysInMonth(month);
  const totals = Array.from({ length: days }, () => [] as number[]);
  for (const t of txInMonth(data.transactions, month)) if (t.type === 'expense') totals[Number(t.date.slice(8, 10)) - 1].push(t.amount);
  return totals.map((a, i) => ({ day: i + 1, label: String(i + 1), amount: sumAmounts(a) }));
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function weekdaySeries(data: AppData, month: string) {
  const totals = WEEKDAYS.map(() => [] as number[]);
  for (const t of txInMonth(data.transactions, month)) if (t.type === 'expense') totals[weekdayOf(t.date)].push(t.amount);
  return WEEKDAYS.map((label, i) => ({ label, amount: sumAmounts(totals[i]), count: totals[i].length }));
}

/** Week 1 = days 1-7, week 2 = 8-14, ... week 5 = 29 to end of month. */
export function weeklySeries(data: AppData, month: string) {
  const weeks = Math.ceil(daysInMonth(month) / 7);
  const totals = Array.from({ length: weeks }, () => [] as number[]);
  for (const t of txInMonth(data.transactions, month)) {
    if (t.type === 'expense') totals[Math.floor((Number(t.date.slice(8, 10)) - 1) / 7)].push(t.amount);
  }
  return totals.map((a, i) => {
    const start = i * 7 + 1;
    const end = Math.min(start + 6, daysInMonth(month));
    return { label: `Week ${i + 1}`, range: `${start}-${end}`, amount: sumAmounts(a) };
  });
}

/** % change from prev to cur. null when prev is 0 (change is undefined). */
export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return null;
  return ((cur - prev) / Math.abs(prev)) * 100;
}
