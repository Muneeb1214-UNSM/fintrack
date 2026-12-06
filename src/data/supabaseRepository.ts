// Cloud mode: reads and writes the Supabase (Postgres) tables defined in
// supabase/schema.sql. Database columns use snake_case; the app uses
// camelCase, so each table has a small "to row" / "from row" mapper.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AppData, Category, MonthlyBudget, RecurringRule, Transaction } from '../types';
import type { Repository } from './repository';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase is used only when both env values are present. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey, {
        // PKCE: email links come back as ?code=… (not #tokens), which works with
        // the app's #/page URLs.
        auth: { flowType: 'pkce' },
      })
    : null;

type Row = Record<string, unknown>;

function check(error: { message: string } | null) {
  if (error) throw new Error(`Database error: ${error.message}`);
}

const catTo = (c: Category, uid: string): Row => ({
  id: c.id, user_id: uid, name: c.name, kind: c.kind, color: c.color, is_default: c.isDefault, created_at: c.createdAt,
});
const catFrom = (r: Row): Category => ({
  id: r.id as string, name: r.name as string, kind: r.kind as Category['kind'], color: r.color as string,
  isDefault: r.is_default as boolean, createdAt: r.created_at as string,
});

const txTo = (t: Transaction, uid: string): Row => ({
  id: t.id, user_id: uid, type: t.type, title: t.title, amount: t.amount, category_id: t.categoryId, date: t.date,
  payment_method: t.paymentMethod, paid_from: t.type === 'expense' ? (t.paidFrom ?? 'budget') : null,
  notes: t.notes, recurring_id: t.recurringId, is_sample: t.isSample,
  created_at: t.createdAt, updated_at: t.updatedAt,
});
const txFrom = (r: Row): Transaction => ({
  id: r.id as string, type: r.type as Transaction['type'], title: r.title as string, amount: Number(r.amount),
  categoryId: r.category_id as string, date: r.date as string, paymentMethod: r.payment_method as Transaction['paymentMethod'],
  paidFrom: r.type === 'expense' ? ((r.paid_from as Transaction['paidFrom']) ?? 'budget') : undefined,
  notes: (r.notes as string) ?? '', recurringId: (r.recurring_id as string | null) ?? null, isSample: r.is_sample as boolean,
  createdAt: r.created_at as string, updatedAt: r.updated_at as string,
});

const budgetTo = (b: MonthlyBudget, uid: string): Row => ({
  id: b.id, user_id: uid, month: b.month, total: b.total, category_limits: b.categoryLimits, updated_at: b.updatedAt,
});
const budgetFrom = (r: Row): MonthlyBudget => ({
  id: r.id as string, month: r.month as string, total: Number(r.total),
  categoryLimits: Object.fromEntries(Object.entries((r.category_limits as Record<string, unknown>) ?? {}).map(([k, v]) => [k, Number(v)])),
  updatedAt: r.updated_at as string,
});

const ruleTo = (x: RecurringRule, uid: string): Row => ({
  id: x.id, user_id: uid, type: x.type, title: x.title, amount: x.amount, category_id: x.categoryId,
  payment_method: x.paymentMethod, paid_from: x.type === 'expense' ? (x.paidFrom ?? 'budget') : null,
  notes: x.notes, day_of_month: x.dayOfMonth, start_month: x.startMonth,
  end_month: x.endMonth, active: x.active, generated_months: x.generatedMonths, created_at: x.createdAt,
});
const ruleFrom = (r: Row): RecurringRule => ({
  id: r.id as string, type: r.type as RecurringRule['type'], title: r.title as string, amount: Number(r.amount),
  categoryId: r.category_id as string, paymentMethod: r.payment_method as RecurringRule['paymentMethod'],
  paidFrom: r.type === 'expense' ? ((r.paid_from as RecurringRule['paidFrom']) ?? 'budget') : undefined,
  notes: (r.notes as string) ?? '', dayOfMonth: r.day_of_month as number, startMonth: r.start_month as string,
  endMonth: (r.end_month as string | null) ?? null, active: r.active as boolean,
  generatedMonths: (r.generated_months as string[]) ?? [], createdAt: r.created_at as string,
});

/** Reads every row of a table, 1000 at a time (Supabase's default page size). */
async function fetchAll(db: SupabaseClient, table: string): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select('*').range(from, from + 999);
    check(error);
    out.push(...((data as Row[]) ?? []));
    if (!data || data.length < 1000) return out;
  }
}

export class SupabaseRepository implements Repository {
  constructor(private db: SupabaseClient, private uid: string) {}

  async load(): Promise<AppData> {
    const [c, t, b, r] = await Promise.all([
      fetchAll(this.db, 'categories'),
      fetchAll(this.db, 'transactions'),
      fetchAll(this.db, 'budgets'),
      fetchAll(this.db, 'recurring_rules'),
    ]);
    return { categories: c.map(catFrom), transactions: t.map(txFrom), budgets: b.map(budgetFrom), recurring: r.map(ruleFrom) };
  }

  async saveTransactions(txs: Transaction[]) {
    if (!txs.length) return;
    check((await this.db.from('transactions').upsert(txs.map((t) => txTo(t, this.uid)))).error);
  }
  async deleteTransactions(ids: string[]) {
    if (!ids.length) return;
    check((await this.db.from('transactions').delete().in('id', ids)).error);
  }
  async saveCategory(c: Category) {
    await this.saveCategories([c]);
  }
  async saveCategories(cs: Category[]) {
    if (!cs.length) return;
    check((await this.db.from('categories').upsert(cs.map((c) => catTo(c, this.uid)))).error);
  }
  async deleteCategory(id: string) {
    check((await this.db.from('categories').delete().eq('id', id)).error);
  }
  async saveBudget(b: MonthlyBudget) {
    check((await this.db.from('budgets').upsert(budgetTo(b, this.uid), { onConflict: 'user_id,month' })).error);
  }
  async deleteBudget(id: string) {
    check((await this.db.from('budgets').delete().eq('id', id)).error);
  }
  async saveRecurring(rules: RecurringRule[]) {
    if (!rules.length) return;
    check((await this.db.from('recurring_rules').upsert(rules.map((r) => ruleTo(r, this.uid)))).error);
  }
  async deleteRecurring(id: string) {
    // transactions.recurring_id is "on delete set null", so history is kept.
    check((await this.db.from('recurring_rules').delete().eq('id', id)).error);
  }

  /**
   * Deletes this user's rows, then inserts the given data.
   * Note: this is several requests, not one database transaction. If the
   * connection drops half-way, run the restore again from the same backup.
   */
  async replaceAll(data: AppData) {
    for (const table of ['transactions', 'recurring_rules', 'budgets', 'categories']) {
      check((await this.db.from(table).delete().eq('user_id', this.uid)).error);
    }
    const chunks = <T,>(xs: T[]) => Array.from({ length: Math.ceil(xs.length / 500) }, (_, i) => xs.slice(i * 500, i * 500 + 500));
    for (const part of chunks(data.categories)) check((await this.db.from('categories').insert(part.map((c) => catTo(c, this.uid)))).error);
    for (const part of chunks(data.recurring)) check((await this.db.from('recurring_rules').insert(part.map((r) => ruleTo(r, this.uid)))).error);
    for (const part of chunks(data.budgets)) check((await this.db.from('budgets').insert(part.map((b) => budgetTo(b, this.uid)))).error);
    for (const part of chunks(data.transactions)) check((await this.db.from('transactions').insert(part.map((t) => txTo(t, this.uid)))).error);
  }
}
