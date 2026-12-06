// Formatting and date helpers.
// Dates are stored as plain "YYYY-MM-DD" strings in local time. We never use
// toISOString() for dates, because that converts to UTC and can shift the day
// (e.g. 1 AM in Pakistan is still "yesterday" in UTC).

const pkr = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 0 });

/** 12000 -> "PKR 12,000"; -500 -> "-PKR 500" */
export function formatPKR(value: number): string {
  const v = Number.isFinite(value) ? value : 0;
  const s = `PKR ${pkr.format(Math.abs(v))}`;
  return v < 0 ? `-${s}` : s;
}

/** Short form for chart axes: 1500 -> "1.5k", 2500000 -> "2.5M" */
export function formatCompact(value: number): string {
  const a = Math.abs(value);
  if (a >= 1_000_000) return `${+(value / 1_000_000).toFixed(1)}M`;
  if (a >= 1_000) return `${+(value / 1_000).toFixed(1)}k`;
  return `${Math.round(value)}`;
}

export function formatPercent(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(digits)}%`;
}

/** Adds money safely: works in paisa (integers) to avoid 0.1 + 0.2 style float errors. */
export function sumAmounts(values: number[]): number {
  let paisa = 0;
  for (const v of values) paisa += Math.round(v * 100);
  return paisa / 100;
}

export function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

export function currentMonth(): string {
  return todayString().slice(0, 7);
}

export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** "2026-01" + 1 -> "2026-02"; handles year boundaries. */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Inclusive list of months from `from` to `to`. Empty if from > to. */
export function monthRange(from: string, to: string): string[] {
  const out: string[] = [];
  let m = from;
  let guard = 0;
  while (m <= to && guard++ < 1200) {
    out.push(m);
    m = addMonths(m, 1);
  }
  return out;
}

export function formatMonth(month: string, style: 'long' | 'short' = 'long'): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: style, year: 'numeric' });
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** 0 = Sunday ... 6 = Saturday, computed in local time. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function isValidDateString(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isValidMonthString(s: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}
