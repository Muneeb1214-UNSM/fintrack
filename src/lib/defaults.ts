import type { Category, CategoryKind } from '../types';

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Colour palette used for categories (also used by the charts). */
export const CATEGORY_COLORS = [
  '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
  '#14b8a6', '#f97316', '#6366f1', '#84cc16', '#06b6d4', '#a855f7', '#64748b',
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Food & Groceries',
  'Transportation',
  'Education',
  'Hostel / Rent',
  'Mobile & Internet',
  'Shopping',
  'Entertainment',
  'Health',
  'Personal Care',
  'Bills & Utilities',
  'Other',
];

export const DEFAULT_INCOME_SOURCES = ['Salary', 'Freelancing', 'Business', 'Allowance', 'Other Income'];

function make(name: string, kind: CategoryKind, i: number): Category {
  return {
    id: newId(),
    name,
    kind,
    color: kind === 'expense' ? CATEGORY_COLORS[i % CATEGORY_COLORS.length] : CATEGORY_COLORS[(i + 6) % CATEGORY_COLORS.length],
    isDefault: true,
    createdAt: nowIso(),
  };
}

/** Created once for every new user. */
export function defaultCategories(): Category[] {
  return [
    ...DEFAULT_EXPENSE_CATEGORIES.map((n, i) => make(n, 'expense', i)),
    ...DEFAULT_INCOME_SOURCES.map((n, i) => make(n, 'income', i)),
  ];
}

export function pickColor(existing: Category[]): string {
  const used = new Set(existing.map((c) => c.color));
  return CATEGORY_COLORS.find((c) => !used.has(c)) ?? CATEGORY_COLORS[existing.length % CATEGORY_COLORS.length];
}
