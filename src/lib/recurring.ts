// Recurring transactions (rent, salary, internet bill...).
// Each time the app loads, generateDue() checks every active rule and creates
// the transactions whose date has arrived. A rule remembers which months it
// has already generated, so if you delete one generated transaction it is
// not created again.

import type { RecurringRule, Transaction } from '../types';
import { daysInMonth, monthRange, todayString } from './format';
import { newId, nowIso } from './defaults';

export function dueDate(rule: RecurringRule, month: string): string {
  const day = Math.min(rule.dayOfMonth, daysInMonth(month));
  return `${month}-${String(day).padStart(2, '0')}`;
}

export function generateDue(
  rules: RecurringRule[],
  transactions: Transaction[],
  today = todayString(),
): { newTransactions: Transaction[]; updatedRules: RecurringRule[] } {
  const newTransactions: Transaction[] = [];
  const updatedRules: RecurringRule[] = [];
  const thisMonth = today.slice(0, 7);

  for (const rule of rules) {
    if (!rule.active) continue;
    const last = rule.endMonth && rule.endMonth < thisMonth ? rule.endMonth : thisMonth;
    const done = new Set(rule.generatedMonths);
    // Safety net: a month that already has a transaction from this rule counts as done.
    for (const t of transactions) if (t.recurringId === rule.id) done.add(t.date.slice(0, 7));
    const added: string[] = [];
    for (const m of monthRange(rule.startMonth, last)) {
      if (done.has(m)) {
        if (!rule.generatedMonths.includes(m)) added.push(m);
        continue;
      }
      const date = dueDate(rule, m);
      if (date > today) continue; // not due yet
      const ts = nowIso();
      newTransactions.push({
        id: newId(),
        type: rule.type,
        title: rule.title,
        amount: rule.amount,
        categoryId: rule.categoryId,
        date,
        paymentMethod: rule.paymentMethod,
        paidFrom: rule.type === 'expense' ? (rule.paidFrom ?? 'budget') : undefined,
        notes: rule.notes,
        recurringId: rule.id,
        isSample: false,
        createdAt: ts,
        updatedAt: ts,
      });
      added.push(m);
    }
    if (added.length) updatedRules.push({ ...rule, generatedMonths: [...rule.generatedMonths, ...added].sort() });
  }
  return { newTransactions, updatedRules };
}
