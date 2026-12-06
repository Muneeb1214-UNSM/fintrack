// Input validation. Every form runs these checks before saving, and backups
// are checked with validateBackup() before they replace any data.

import {
  PAYMENT_METHODS,
  type AppData,
  type Category,
  type MonthlyBudget,
  type RecurringRule,
  type Transaction,
  type TransactionInput,
} from '../types';
import { isValidDateString, isValidMonthString } from './format';

export const MAX_AMOUNT = 1_000_000_000; // PKR 1 billion: a sanity ceiling against typos
export type FieldErrors = Partial<Record<string, string>>;

export function validateAmount(amount: number, { allowZero = false } = {}): string | undefined {
  if (!Number.isFinite(amount)) return 'Enter a valid number.';
  if (allowZero ? amount < 0 : amount <= 0) return allowZero ? 'Amount cannot be negative.' : 'Amount must be greater than 0.';
  if (amount > MAX_AMOUNT) return 'Amount is too large.';
  if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6) return 'Use at most 2 decimal places.';
  return undefined;
}

export function validateTransaction(input: TransactionInput, categories: Category[]): FieldErrors {
  const e: FieldErrors = {};
  const title = input.title.trim();
  if (!title) e.title = 'Title is required.';
  else if (title.length > 100) e.title = 'Keep the title under 100 characters.';

  const amountErr = validateAmount(input.amount);
  if (amountErr) e.amount = amountErr;

  const cat = categories.find((c) => c.id === input.categoryId);
  if (!cat) e.categoryId = input.type === 'income' ? 'Choose an income source.' : 'Choose a category.';
  else if (cat.kind !== input.type) e.categoryId = 'This category does not match the transaction type.';

  if (!isValidDateString(input.date)) e.date = 'Choose a valid date.';
  else {
    const y = Number(input.date.slice(0, 4));
    if (y < 2000 || y > 2100) e.date = 'Year must be between 2000 and 2100.';
  }

  if (!PAYMENT_METHODS.includes(input.paymentMethod)) e.paymentMethod = 'Choose a payment method.';
  if (input.type === 'expense' && input.paidFrom !== undefined && input.paidFrom !== 'budget' && input.paidFrom !== 'income')
    e.paidFrom = 'Choose Budget or Income.';
  if (input.notes.length > 500) e.notes = 'Keep notes under 500 characters.';
  return e;
}

export function validateCategoryName(name: string, kind: Category['kind'], categories: Category[], ignoreId?: string): string | undefined {
  const n = name.trim();
  if (!n) return 'Name is required.';
  if (n.length > 40) return 'Keep the name under 40 characters.';
  const dup = categories.some((c) => c.kind === kind && c.id !== ignoreId && c.name.trim().toLowerCase() === n.toLowerCase());
  if (dup) return 'That name already exists.';
  return undefined;
}

export function hasErrors(e: FieldErrors): boolean {
  return Object.values(e).some(Boolean);
}

// ---------- Backup validation ----------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isId = (v: unknown): v is string => isStr(v) && UUID_RE.test(v);

function fail(msg: string): never {
  throw new Error(`Invalid backup file: ${msg}`);
}

/**
 * Checks a parsed backup JSON file and returns clean AppData.
 * Throws an Error with a readable message if anything is wrong.
 */
export function validateBackup(raw: unknown): AppData {
  if (!isObj(raw)) fail('not a JSON object.');
  if (raw.app !== 'fintrack') fail('this file was not exported from this app.');
  const d = raw.data;
  if (!isObj(d)) fail('missing "data" section.');
  for (const k of ['categories', 'transactions', 'budgets', 'recurring']) {
    if (!Array.isArray(d[k])) fail(`"${k}" must be a list.`);
  }

  const categories: Category[] = (d.categories as unknown[]).map((c, i) => {
    if (!isObj(c) || !isId(c.id) || !isStr(c.name) || !c.name.trim() || (c.kind !== 'income' && c.kind !== 'expense'))
      fail(`category #${i + 1} is malformed.`);
    return {
      id: c.id,
      name: c.name.trim().slice(0, 40),
      kind: c.kind,
      color: isStr(c.color) && /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#64748b',
      isDefault: c.isDefault === true,
      createdAt: isStr(c.createdAt) ? c.createdAt : new Date().toISOString(),
    };
  });
  const catIds = new Map(categories.map((c) => [c.id, c.kind]));

  const recurring: RecurringRule[] = (d.recurring as unknown[]).map((r, i) => {
    if (
      !isObj(r) || !isId(r.id) || (r.type !== 'income' && r.type !== 'expense') || !isStr(r.title) ||
      !isNum(r.amount) || r.amount <= 0 || !isId(r.categoryId) || catIds.get(r.categoryId) !== r.type ||
      !isNum(r.dayOfMonth) || r.dayOfMonth < 1 || r.dayOfMonth > 31 || !isStr(r.startMonth) || !isValidMonthString(r.startMonth)
    )
      fail(`recurring rule #${i + 1} is malformed.`);
    return {
      id: r.id,
      type: r.type,
      title: r.title.slice(0, 100),
      amount: r.amount,
      categoryId: r.categoryId,
      paymentMethod: PAYMENT_METHODS.includes(r.paymentMethod as never) ? (r.paymentMethod as RecurringRule['paymentMethod']) : 'Cash',
      paidFrom: r.type === 'expense' ? (r.paidFrom === 'income' ? 'income' : 'budget') : undefined,
      notes: isStr(r.notes) ? r.notes.slice(0, 500) : '',
      dayOfMonth: Math.round(r.dayOfMonth),
      startMonth: r.startMonth,
      endMonth: isStr(r.endMonth) && isValidMonthString(r.endMonth) ? r.endMonth : null,
      active: r.active !== false,
      generatedMonths: Array.isArray(r.generatedMonths) ? r.generatedMonths.filter((m): m is string => isStr(m) && isValidMonthString(m)) : [],
      createdAt: isStr(r.createdAt) ? r.createdAt : new Date().toISOString(),
    };
  });
  const ruleIds = new Set(recurring.map((r) => r.id));

  const transactions: Transaction[] = (d.transactions as unknown[]).map((t, i) => {
    if (
      !isObj(t) || !isId(t.id) || (t.type !== 'income' && t.type !== 'expense') || !isStr(t.title) ||
      !isNum(t.amount) || t.amount <= 0 || t.amount > MAX_AMOUNT || !isId(t.categoryId) ||
      catIds.get(t.categoryId) !== t.type || !isStr(t.date) || !isValidDateString(t.date)
    )
      fail(`transaction #${i + 1} is malformed.`);
    return {
      id: t.id,
      type: t.type,
      title: t.title.slice(0, 100),
      amount: Math.round(t.amount * 100) / 100,
      categoryId: t.categoryId,
      date: t.date,
      paymentMethod: PAYMENT_METHODS.includes(t.paymentMethod as never) ? (t.paymentMethod as Transaction['paymentMethod']) : 'Cash',
      paidFrom: t.type === 'expense' ? (t.paidFrom === 'income' ? 'income' : 'budget') : undefined,
      notes: isStr(t.notes) ? t.notes.slice(0, 500) : '',
      recurringId: isId(t.recurringId) && ruleIds.has(t.recurringId) ? t.recurringId : null,
      isSample: t.isSample === true,
      createdAt: isStr(t.createdAt) ? t.createdAt : new Date().toISOString(),
      updatedAt: isStr(t.updatedAt) ? t.updatedAt : new Date().toISOString(),
    };
  });

  const seenMonths = new Set<string>();
  const budgets: MonthlyBudget[] = (d.budgets as unknown[]).map((b, i) => {
    if (!isObj(b) || !isId(b.id) || !isStr(b.month) || !isValidMonthString(b.month) || !isNum(b.total) || b.total < 0)
      fail(`budget #${i + 1} is malformed.`);
    if (seenMonths.has(b.month)) fail(`two budgets for ${b.month}.`);
    seenMonths.add(b.month);
    const limits: Record<string, number> = {};
    if (isObj(b.categoryLimits)) {
      for (const [k, v] of Object.entries(b.categoryLimits)) if (catIds.get(k) === 'expense' && isNum(v) && v > 0) limits[k] = v;
    }
    return { id: b.id, month: b.month, total: b.total, categoryLimits: limits, updatedAt: isStr(b.updatedAt) ? b.updatedAt : new Date().toISOString() };
  });

  return { categories, transactions, budgets, recurring };
}
