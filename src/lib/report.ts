// Builds the Monthly Financial Report from real data.

import type { AppData, Transaction } from '../types';
import { monthSummary, pctChange, type CategoryTotal, type MonthSummary } from './calculations';
import { addMonths, formatDate, formatMonth, formatPKR, todayString } from './format';

export interface MonthlyReport {
  month: string;
  monthLabel: string;
  isPartial: boolean;
  current: MonthSummary;
  previous: MonthSummary;
  topCategory: CategoryTotal | null;
  highestExpense: Transaction | null;
  changes: { income: number | null; expenses: number | null; savings: number | null };
  overview: string[];
}

export function buildMonthlyReport(data: AppData, month: string, today = todayString()): MonthlyReport {
  const current = monthSummary(data, month, today);
  const previous = monthSummary(data, addMonths(month, -1), today);
  const topCategory = current.byCategory[0] ?? null;
  const prevLabel = formatMonth(addMonths(month, -1));

  const overview: string[] = [];
  if (current.incomeCount + current.expenseCount === 0) {
    overview.push(`No transactions were recorded for ${formatMonth(month)}.`);
  } else {
    overview.push(
      `In ${formatMonth(month)} you received ${formatPKR(current.income)} and spent ${formatPKR(current.expenses)}, ` +
        (current.savings >= 0
          ? `saving ${formatPKR(current.savings)}${current.savingsRate !== null ? ` (${Math.round(current.savingsRate)}% of income)` : ''}.`
          : `which is ${formatPKR(Math.abs(current.savings))} more than you received.`),
    );
    if (topCategory) {
      const rest = current.byCategory.slice(1, 3).map((c) => `${c.name} (${formatPKR(c.amount)})`);
      overview.push(
        `Most of your money went to ${topCategory.name}: ${formatPKR(topCategory.amount)}, ${Math.round(topCategory.share)}% of all spending` +
          (rest.length ? `, followed by ${rest.join(' and ')}.` : '.'),
      );
    }
    if (current.highestExpense) {
      overview.push(
        `Your largest single expense was "${current.highestExpense.title}" for ${formatPKR(current.highestExpense.amount)} on ${formatDate(current.highestExpense.date)}.`,
      );
    }
    if (current.incomeExpenses > 0) {
      overview.push(
        `${formatPKR(current.budgetExpenses)} was paid from your budget and ${formatPKR(current.incomeExpenses)} directly from income, leaving ${formatPKR(current.incomeRemaining)} of income unspent.`,
      );
    }
    if (current.hasBudget) {
      overview.push(
        current.remaining >= 0
          ? `You used ${Math.round(current.usagePct!)}% of your ${formatPKR(current.budget)} budget, leaving ${formatPKR(current.remaining)}.`
          : `You went over your ${formatPKR(current.budget)} budget by ${formatPKR(Math.abs(current.remaining))}.`,
      );
    } else {
      overview.push('No monthly budget was set for this month.');
    }
    const ch = pctChange(current.expenses, previous.expenses);
    if (ch !== null) {
      overview.push(`Compared with ${prevLabel}, your spending ${ch >= 0 ? 'rose' : 'fell'} by ${Math.abs(Math.round(ch))}%.`);
    } else if (previous.incomeCount + previous.expenseCount === 0) {
      overview.push(`There is no data for ${prevLabel} to compare with.`);
    }
  }

  return {
    month,
    monthLabel: formatMonth(month),
    isPartial: month === today.slice(0, 7),
    current,
    previous,
    topCategory,
    highestExpense: current.highestExpense,
    changes: {
      income: pctChange(current.income, previous.income),
      expenses: pctChange(current.expenses, previous.expenses),
      savings: pctChange(current.savings, previous.savings),
    },
    overview,
  };
}
