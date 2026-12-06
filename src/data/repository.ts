// The Repository is the ONLY place the app reads and writes data.
// Two implementations exist:
//   - LocalRepository    -> browser localStorage (works with zero setup)
//   - SupabaseRepository -> Postgres database in the cloud
// Pages and components never know which one is in use. That is the
// "upgrade path": switching to Supabase needs no UI changes.

import type { AppData, Category, MonthlyBudget, RecurringRule, Transaction } from '../types';

export interface Repository {
  load(): Promise<AppData>;
  /** Insert or update (matched by id). */
  saveTransactions(txs: Transaction[]): Promise<void>;
  deleteTransactions(ids: string[]): Promise<void>;
  saveCategory(c: Category): Promise<void>;
  saveCategories(cs: Category[]): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  saveBudget(b: MonthlyBudget): Promise<void>;
  deleteBudget(id: string): Promise<void>;
  saveRecurring(rules: RecurringRule[]): Promise<void>;
  deleteRecurring(id: string): Promise<void>;
  /** Used by "Restore backup" and "Delete all data". */
  replaceAll(data: AppData): Promise<void>;
}

export const emptyData = (): AppData => ({ categories: [], transactions: [], budgets: [], recurring: [] });
