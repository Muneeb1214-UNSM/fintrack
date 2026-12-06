// Demo data, ONLY loaded when you click "Load sample data" in Settings.
// Every sample transaction has isSample = true, it is labelled "Sample" in
// the lists, and "Remove sample data" deletes exactly these records and
// nothing else.

import type { Category, PaymentMethod, Transaction } from '../types';
import { addMonths, currentMonth, daysInMonth, todayString } from './format';
import { newId, nowIso } from './defaults';

type Row = [day: number, title: string, category: string, amount: number, method: PaymentMethod];

const EXPENSES: Row[] = [
  [1, 'Hostel rent', 'Hostel / Rent', 12000, 'Bank'],
  [2, 'Monthly groceries', 'Food & Groceries', 6500, 'Cash'],
  [3, 'Mobile package', 'Mobile & Internet', 1200, 'JazzCash'],
  [5, 'Bus pass', 'Transportation', 2500, 'Cash'],
  [7, 'Course books', 'Education', 3200, 'Easypaisa'],
  [9, 'Dinner with friends', 'Food & Groceries', 1800, 'Cash'],
  [11, 'Electricity bill share', 'Bills & Utilities', 2100, 'Bank'],
  [13, 'Careem rides', 'Transportation', 1400, 'Easypaisa'],
  [15, 'Pharmacy', 'Health', 950, 'Cash'],
  [17, 'New shirt', 'Shopping', 2800, 'Card'],
  [19, 'Snacks and tea', 'Food & Groceries', 900, 'Cash'],
  [21, 'Cinema', 'Entertainment', 1500, 'JazzCash'],
  [23, 'Haircut', 'Personal Care', 600, 'Cash'],
  [25, 'Weekly groceries', 'Food & Groceries', 2400, 'Cash'],
  [27, 'Printing & stationery', 'Education', 700, 'Cash'],
];

const INCOME: Row[] = [
  [1, 'Monthly allowance', 'Allowance', 30000, 'Bank'],
  [10, 'Freelance logo project', 'Freelancing', 15000, 'Easypaisa'],
  [20, 'Part-time tutoring', 'Other Income', 8000, 'Cash'],
];

/** Builds sample transactions for the last 3 months (up to today). */
export function buildSampleTransactions(categories: Category[]): Transaction[] {
  const find = (name: string, kind: Category['kind']) =>
    categories.find((c) => c.kind === kind && c.name === name) ?? categories.find((c) => c.kind === kind);
  const today = todayString();
  const out: Transaction[] = [];
  const cur = currentMonth();
  [-2, -1, 0].forEach((offset, mi) => {
    const m = addMonths(cur, offset);
    // Vary amounts a little per month so trends are visible.
    const factor = [0.9, 1.05, 1][mi];
    const add = (rows: Row[], type: Transaction['type']) => {
      for (const [day, title, cat, amount, method] of rows) {
        const date = `${m}-${String(Math.min(day, daysInMonth(m))).padStart(2, '0')}`;
        if (date > today) continue;
        const c = find(cat, type);
        if (!c) continue;
        const ts = nowIso();
        out.push({
          id: newId(), type, title, amount: type === 'expense' ? Math.round(amount * factor) : amount, categoryId: c.id, date,
          paymentMethod: method, notes: 'Sample data', recurringId: null, isSample: true, createdAt: ts, updatedAt: ts,
        });
      }
    };
    add(EXPENSES, 'expense');
    add(INCOME, 'income');
  });
  return out;
}
