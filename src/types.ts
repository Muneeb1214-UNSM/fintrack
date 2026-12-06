// Central type definitions. Every part of the app uses these shapes,
// whether data comes from browser storage (local mode) or Supabase.

export type TxType = 'income' | 'expense';

/** A category is used for expenses ("Food & Groceries") or income sources ("Salary"). */
export type CategoryKind = TxType;

/**
 * Where an expense's money comes from:
 *  - 'budget' : counts against the monthly budget (and category limits)
 *  - 'income' : paid out of the month's income, tracked separately
 */
export type PaidFrom = 'budget' | 'income';
export const PAID_FROM_LABEL: Record<PaidFrom, string> = { budget: 'Budget', income: 'Income' };

export const PAYMENT_METHODS = ['Cash', 'JazzCash', 'Easypaisa', 'Bank', 'Card', 'Other'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TxType;
  title: string;
  /** Amount in PKR, always positive. The `type` says whether it is money in or out. */
  amount: number;
  /** Expense category or income source (both live in the categories list). */
  categoryId: string;
  /** Local calendar date, "YYYY-MM-DD". */
  date: string;
  paymentMethod: PaymentMethod;
  /** Expenses only. Missing on older records = 'budget'. */
  paidFrom?: PaidFrom;
  notes: string;
  /** Set when the transaction was created automatically by a recurring rule. */
  recurringId: string | null;
  /** True only for demo data loaded from Settings, so it can be removed cleanly. */
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBudget {
  id: string;
  /** "YYYY-MM" */
  month: string;
  /** Overall budget for the month (0 = not set). */
  total: number;
  /** categoryId -> limit in PKR. Categories without an entry have no limit. */
  categoryLimits: Record<string, number>;
  updatedAt: string;
}

export interface RecurringRule {
  id: string;
  type: TxType;
  title: string;
  amount: number;
  categoryId: string;
  paymentMethod: PaymentMethod;
  /** Expenses only: budget or income. */
  paidFrom?: PaidFrom;
  notes: string;
  /** Day of month the transaction is created on (1-31; clamped to month length). */
  dayOfMonth: number;
  /** First month to generate, "YYYY-MM". */
  startMonth: string;
  /** Last month to generate, or null for "no end". */
  endMonth: string | null;
  active: boolean;
  /** Months already generated, so a deleted transaction is not re-created. */
  generatedMonths: string[];
  createdAt: string;
}

export interface AppData {
  categories: Category[];
  transactions: Transaction[];
  budgets: MonthlyBudget[];
  recurring: RecurringRule[];
}

export interface User {
  id: string;
  email: string;
  name: string;
}

/** The fields a user fills in on the transaction form. */
export interface TransactionInput {
  type: TxType;
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  paymentMethod: PaymentMethod;
  paidFrom?: PaidFrom;
  notes: string;
}

/** Expense -> its source (default 'budget'); income -> null. */
export function paidFromOf(t: { type: TxType; paidFrom?: PaidFrom }): PaidFrom | null {
  return t.type === 'expense' ? (t.paidFrom ?? 'budget') : null;
}
