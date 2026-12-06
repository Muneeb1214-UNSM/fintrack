// Smart Financial Assistant: simple, transparent rules.
// Every insight is computed from your recorded transactions and budgets.
// Nothing is guessed: if there is not enough data for a rule, it stays silent.

import type { AppData } from '../types';
import { budgetAlerts, monthSummary, pctChange } from './calculations';
import { addMonths, daysInMonth, formatMonth, formatPKR, todayString } from './format';

export type InsightTone = 'good' | 'info' | 'warning' | 'danger';

export interface Insight {
  id: string;
  tone: InsightTone;
  title: string;
  message: string;
}

const ordinal = ['highest', 'second-highest', 'third-highest'];

export function generateInsights(data: AppData, month: string, today = todayString()): Insight[] {
  const out: Insight[] = [];
  const s = monthSummary(data, month, today);
  const prevMonth = addMonths(month, -1);
  const p = monthSummary(data, prevMonth, today);
  const prevLabel = formatMonth(prevMonth);

  if (s.expenseCount === 0 && s.incomeCount === 0) {
    out.push({
      id: 'empty',
      tone: 'info',
      title: 'No transactions yet',
      message: `Nothing has been recorded for ${formatMonth(month)}. Add your income and expenses to get insights.`,
    });
    return out;
  }

  // 1. Budget usage
  if (s.hasBudget && s.usagePct !== null) {
    const pct = Math.round(s.usagePct);
    const tone = pct >= 100 ? 'danger' : pct >= 75 ? 'warning' : 'good';
    out.push({
      id: 'budget-usage',
      tone,
      title: 'Budget usage',
      message:
        pct >= 100
          ? `You have spent ${pct}% of your monthly budget (${formatPKR(s.budgetExpenses)} of ${formatPKR(s.budget)}), ${formatPKR(Math.abs(s.remaining))} over.`
          : `You have spent ${pct}% of your monthly budget. ${formatPKR(s.remaining)} is left.`,
    });

    // Pace projection: only for the current month, only after a few days of data.
    if (month === today.slice(0, 7) && s.daysCounted >= 5 && s.remaining > 0) {
      const perDay = s.budgetExpenses / s.daysCounted;
      const projected = perDay * daysInMonth(month);
      if (projected > s.budget) {
        out.push({
          id: 'pace',
          tone: 'warning',
          title: 'Spending pace',
          message: `At your average so far (${formatPKR(Math.round(perDay))}/day from the budget), budget spending would reach about ${formatPKR(Math.round(projected))} by month end — above your ${formatPKR(s.budget)} budget. This is a projection, not a recorded amount.`,
        });
      }
    }
  } else {
    out.push({
      id: 'no-budget',
      tone: 'info',
      title: 'No budget set',
      message: `You haven't set a budget for ${formatMonth(month)}. Setting one lets the app warn you before you overspend.`,
    });
  }

  // 2. Savings
  if (s.income > 0) {
    const rate = Math.round(s.savingsRate!);
    if (s.savings >= 0) {
      out.push({
        id: 'savings',
        tone: rate >= 20 ? 'good' : 'info',
        title: 'Savings',
        message: `You have saved ${rate}% of your income this month (${formatPKR(s.savings)}).`,
      });
    } else {
      out.push({
        id: 'savings',
        tone: 'danger',
        title: 'Spending more than you earn',
        message: `Your expenses are ${formatPKR(Math.abs(s.savings))} more than your recorded income this month.`,
      });
    }
  } else if (s.expenses > 0) {
    out.push({
      id: 'no-income',
      tone: 'info',
      title: 'No income recorded',
      message: `You have recorded ${formatPKR(s.expenses)} of expenses but no income for ${formatMonth(month)}, so this month's balance is ${formatPKR(s.savings)}. Add your income to see your real savings.`,
    });
  }

  // 2b. Income account (expenses paid from income)
  if (s.incomeExpenseCount > 0) {
    if (s.income > 0) {
      const used = Math.round(s.incomeUsedPct!);
      out.push({
        id: 'income-account',
        tone: s.incomeRemaining < 0 ? 'danger' : used >= 75 ? 'warning' : 'info',
        title: 'Income account',
        message:
          s.incomeRemaining < 0
            ? `Expenses paid from income (${formatPKR(s.incomeExpenses)}) are ${formatPKR(Math.abs(s.incomeRemaining))} more than your income.`
            : `You have spent ${used}% of your income directly (${formatPKR(s.incomeExpenses)}). ${formatPKR(s.incomeRemaining)} of income is left.`,
      });
    } else {
      out.push({
        id: 'income-account',
        tone: 'warning',
        title: 'Income account',
        message: `You recorded ${formatPKR(s.incomeExpenses)} of expenses paid from income, but no income for ${formatMonth(month)} yet.`,
      });
    }
  }

  // 3. Top categories
  s.byCategory.slice(0, 3).forEach((c, i) => {
    if (i > 0 && s.byCategory.length < 2) return;
    out.push({
      id: `top-${i}`,
      tone: 'info',
      title: i === 0 ? 'Biggest expense category' : 'Spending breakdown',
      message: `${c.name} is your ${ordinal[i]} expense (${formatPKR(c.amount)}, ${Math.round(c.share)}% of spending).`,
    });
  });

  // 4. Overall spending vs previous month
  if (p.expenses > 0 && s.expenses > 0) {
    const ch = pctChange(s.expenses, p.expenses)!;
    if (Math.abs(ch) >= 5) {
      out.push({
        id: 'vs-prev',
        tone: ch > 0 ? 'warning' : 'good',
        title: ch > 0 ? 'Spending is increasing' : 'Spending is decreasing',
        message: `Total spending is ${Math.abs(Math.round(ch))}% ${ch > 0 ? 'higher' : 'lower'} than ${prevLabel} (${formatPKR(s.expenses)} vs ${formatPKR(p.expenses)}).${
          month === today.slice(0, 7) ? ' Note: this month is not over yet.' : ''
        }`,
      });
    }
  }

  // 5. Category changes vs previous month (only meaningful changes: >=20% and >= PKR 500)
  const prevBy = new Map(p.byCategory.map((c) => [c.categoryId, c.amount]));
  for (const c of s.byCategory) {
    const before = prevBy.get(c.categoryId);
    if (!before) continue;
    const ch = pctChange(c.amount, before)!;
    if (Math.abs(ch) >= 20 && Math.abs(c.amount - before) >= 500) {
      out.push({
        id: `cat-${c.categoryId}`,
        tone: ch > 0 ? 'warning' : 'good',
        title: `${c.name} ${ch > 0 ? 'up' : 'down'}`,
        message: `Your ${c.name} expenses are ${Math.abs(Math.round(ch))}% ${ch > 0 ? 'higher' : 'lower'} than last month (${formatPKR(c.amount)} vs ${formatPKR(before)}).`,
      });
    }
  }

  // 6. Three-month rising trend
  const m2 = monthSummary(data, addMonths(month, -2), today);
  if (m2.expenses > 0 && p.expenses > m2.expenses && s.expenses > p.expenses && month !== today.slice(0, 7)) {
    out.push({
      id: 'trend',
      tone: 'warning',
      title: 'Three months of rising spending',
      message: `Spending has gone up for three months in a row: ${formatPKR(m2.expenses)} → ${formatPKR(p.expenses)} → ${formatPKR(s.expenses)}.`,
    });
  }

  // 7. One large expense
  if (s.highestExpense && s.expenses > 0 && s.expenseCount > 1) {
    const share = (s.highestExpense.amount / s.expenses) * 100;
    if (share >= 30) {
      out.push({
        id: 'big-one',
        tone: 'info',
        title: 'One large expense',
        message: `"${s.highestExpense.title}" (${formatPKR(s.highestExpense.amount)}) is ${Math.round(share)}% of this month's spending.`,
      });
    }
  }

  // 8. Category budget alerts
  for (const [i, a] of budgetAlerts(data, month).entries()) {
    if (a.message.startsWith('Monthly budget') || a.message.startsWith('You have used')) continue; // covered above
    out.push({ id: `alert-${i}`, tone: a.level === 'warning' ? 'warning' : 'danger', title: 'Category budget alert', message: a.message });
  }

  return out;
}
