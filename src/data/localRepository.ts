// Local mode: all data for one user is stored as one JSON document in
// localStorage under "pfm:data:<userId>". Each user on the same browser gets
// a separate key, so their data never mixes.

import type { AppData } from '../types';
import { emptyData, type Repository } from './repository';

function upsert<T extends { id: string }>(list: T[], items: T[]): T[] {
  const map = new Map(list.map((x) => [x.id, x]));
  for (const it of items) map.set(it.id, it);
  return [...map.values()];
}

export class LocalRepository implements Repository {
  private key: string;

  constructor(userId: string, private storage: Storage = localStorage) {
    this.key = `pfm:data:${userId}`;
  }

  private read(): AppData {
    const raw = this.storage.getItem(this.key);
    if (!raw) return emptyData();
    try {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      return { ...emptyData(), ...parsed };
    } catch {
      throw new Error('Saved data is corrupted and could not be read. Restore a backup from Settings.');
    }
  }

  private write(data: AppData) {
    try {
      this.storage.setItem(this.key, JSON.stringify(data));
    } catch {
      throw new Error('Could not save: browser storage is full or blocked. Export a backup and free some space.');
    }
  }

  private update(fn: (d: AppData) => AppData) {
    this.write(fn(this.read()));
  }

  async load() {
    return this.read();
  }
  async saveTransactions(txs: AppData['transactions']) {
    this.update((d) => ({ ...d, transactions: upsert(d.transactions, txs) }));
  }
  async deleteTransactions(ids: string[]) {
    const set = new Set(ids);
    this.update((d) => ({ ...d, transactions: d.transactions.filter((t) => !set.has(t.id)) }));
  }
  async saveCategory(c: AppData['categories'][number]) {
    this.update((d) => ({ ...d, categories: upsert(d.categories, [c]) }));
  }
  async saveCategories(cs: AppData['categories']) {
    this.update((d) => ({ ...d, categories: upsert(d.categories, cs) }));
  }
  async deleteCategory(id: string) {
    this.update((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== id) }));
  }
  async saveBudget(b: AppData['budgets'][number]) {
    // One budget per month: replace any other record for the same month.
    this.update((d) => ({ ...d, budgets: upsert(d.budgets.filter((x) => x.month !== b.month || x.id === b.id), [b]) }));
  }
  async deleteBudget(id: string) {
    this.update((d) => ({ ...d, budgets: d.budgets.filter((b) => b.id !== id) }));
  }
  async saveRecurring(rules: AppData['recurring']) {
    this.update((d) => ({ ...d, recurring: upsert(d.recurring, rules) }));
  }
  async deleteRecurring(id: string) {
    this.update((d) => ({
      ...d,
      recurring: d.recurring.filter((r) => r.id !== id),
      // Keep the transactions it created, just unlink them.
      transactions: d.transactions.map((t) => (t.recurringId === id ? { ...t, recurringId: null } : t)),
    }));
  }
  async replaceAll(data: AppData) {
    this.write(data);
  }
}
