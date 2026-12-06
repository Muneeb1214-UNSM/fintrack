// CSV, JSON backup and PDF export. Everything is generated in the browser;
// nothing is uploaded anywhere.

import type { AppData, Category, Transaction } from '../types';
import { formatDate, formatPKR, todayString } from './format';
import type { MonthlyReport } from './report';

export function downloadFile(filename: string, content: string | Blob, mime: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Escapes one CSV cell. Cells starting with = + - @ are prefixed with ' so
 * spreadsheet apps don't run them as formulas ("CSV injection").
 */
export function csvCell(v: string | number): string {
  let s = String(v);
  const plainNumber = /^[-+]?\d[\d.,]*%?$/.test(s); // e.g. "-12.5%" is safe, leave it alone
  if (typeof v === 'string' && !plainNumber && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number)[][]): string {
  // BOM so Excel opens UTF-8 correctly.
  return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function transactionsCsv(txs: Transaction[], categories: Category[]): string {
  const name = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Unknown';
  const sorted = [...txs].sort((a, b) => a.date.localeCompare(b.date));
  return toCsv([
    ['Date', 'Type', 'Account', 'Title', 'Category / Source', 'Amount (PKR)', 'Payment Method', 'Notes', 'Recurring', 'Sample'],
    ...sorted.map((t) => [
      t.date, t.type === 'income' ? 'Income' : 'Expense', t.type === 'income' || t.paidFrom === 'income' ? 'Income' : 'Budget', t.title, name(t.categoryId), t.amount, t.paymentMethod, t.notes,
      t.recurringId ? 'Yes' : 'No', t.isSample ? 'Yes' : 'No',
    ]),
  ]);
}

export function reportCsv(r: MonthlyReport): string {
  const c = r.current;
  const pct = (v: number | null) => (v === null ? 'n/a' : `${v.toFixed(1)}%`);
  return toCsv([
    ['Monthly Financial Report', r.monthLabel],
    ['Generated', todayString()],
    [],
    ['Metric', 'This month', 'Previous month', 'Change'],
    ['Total income (PKR)', c.income, r.previous.income, pct(r.changes.income)],
    ['Total expenses (PKR)', c.expenses, r.previous.expenses, pct(r.changes.expenses)],
    ['Savings (PKR)', c.savings, r.previous.savings, pct(r.changes.savings)],
    ['Spent from budget (PKR)', c.budgetExpenses, r.previous.budgetExpenses, ''],
    ['Spent from income (PKR)', c.incomeExpenses, r.previous.incomeExpenses, ''],
    ['Remaining income (PKR)', c.incomeRemaining, r.previous.incomeRemaining, ''],
    ['Monthly budget (PKR)', c.budget, r.previous.budget, ''],
    ['Remaining budget (PKR)', c.hasBudget ? c.remaining : 'No budget', '', ''],
    ['Budget utilization', pct(c.usagePct), pct(r.previous.usagePct), ''],
    ['Average daily spending (PKR)', c.avgDailySpending, r.previous.avgDailySpending, ''],
    ['Most expensive category', r.topCategory ? `${r.topCategory.name} (${r.topCategory.amount})` : '-', '', ''],
    ['Highest single expense', r.highestExpense ? `${r.highestExpense.title} (${r.highestExpense.amount}) on ${r.highestExpense.date}` : '-', '', ''],
    [],
    ['Category', 'Amount (PKR)', 'Share'],
    ...c.byCategory.map((x) => [x.name, x.amount, `${x.share.toFixed(1)}%`]),
    [],
    ['Overview'],
    ...r.overview.map((l) => [l]),
  ]);
}

export function backupJson(data: AppData): string {
  return JSON.stringify({ app: 'fintrack', version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

/** jsPDF's built-in fonts only support basic Latin characters. */
const ascii = (s: string) => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[—–]/g, '-').replace(/→/g, '->').replace(/[^\x20-\x7E]/g, '');

/** The PDF library is large, so it is only downloaded when you export a PDF. */
export async function reportPdf(r: MonthlyReport, userName: string) {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const c = r.current;
  const pct = (v: number | null) => (v === null ? 'n/a' : `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`);
  const width = doc.internal.pageSize.getWidth();

  doc.setFillColor(5, 150, 105);
  doc.rect(0, 0, width, 70, 'F');
  doc.setTextColor(255);
  doc.setFontSize(18);
  doc.text('Monthly Financial Report', 40, 38);
  doc.setFontSize(11);
  doc.text(ascii(`${r.monthLabel}  |  ${userName}  |  Generated ${formatDate(todayString())}`), 40, 56);
  doc.setTextColor(30);

  let y = 95;
  if (r.isPartial) {
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text('This month is still in progress; figures cover transactions recorded so far.', 40, y);
    doc.setTextColor(30);
    y += 14;
  }

  autoTable(doc, {
    startY: y,
    head: [['Metric', 'This month', 'Previous month', 'Change']],
    body: [
      ['Total income', formatPKR(c.income), formatPKR(r.previous.income), pct(r.changes.income)],
      ['Total expenses', formatPKR(c.expenses), formatPKR(r.previous.expenses), pct(r.changes.expenses)],
      ['Savings', formatPKR(c.savings), formatPKR(r.previous.savings), pct(r.changes.savings)],
      ['Spent from budget', formatPKR(c.budgetExpenses), formatPKR(r.previous.budgetExpenses), ''],
      ['Spent from income', formatPKR(c.incomeExpenses), formatPKR(r.previous.incomeExpenses), ''],
      ['Remaining income', formatPKR(c.incomeRemaining), formatPKR(r.previous.incomeRemaining), ''],
      ['Monthly budget', c.hasBudget ? formatPKR(c.budget) : 'Not set', r.previous.hasBudget ? formatPKR(r.previous.budget) : 'Not set', ''],
      ['Remaining budget', c.hasBudget ? formatPKR(c.remaining) : '-', '', ''],
      ['Budget utilization', c.usagePct === null ? '-' : `${c.usagePct.toFixed(1)}%`, r.previous.usagePct === null ? '-' : `${r.previous.usagePct.toFixed(1)}%`, ''],
      ['Average daily spending', formatPKR(c.avgDailySpending), formatPKR(r.previous.avgDailySpending), ''],
      ['Most expensive category', r.topCategory ? ascii(`${r.topCategory.name} (${formatPKR(r.topCategory.amount)})`) : '-', '', ''],
      ['Highest single expense', r.highestExpense ? ascii(`${r.highestExpense.title} - ${formatPKR(r.highestExpense.amount)}`) : '-', '', ''],
    ],
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105] },
    styles: { fontSize: 9.5 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  if (c.byCategory.length) {
    autoTable(doc, {
      startY: y,
      head: [['Expense category', 'Amount', 'Share of spending']],
      body: c.byCategory.map((x) => [ascii(x.name), formatPKR(x.amount), `${x.share.toFixed(1)}%`]),
      theme: 'grid',
      headStyles: { fillColor: [51, 65, 85] },
      styles: { fontSize: 9.5 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  }

  if (y > 720) {
    doc.addPage();
    y = 50;
  }
  doc.setFontSize(12);
  doc.text('Overview', 40, y);
  doc.setFontSize(10);
  y += 16;
  for (const line of r.overview) {
    const wrapped = doc.splitTextToSize(ascii(line), width - 80) as string[];
    if (y + wrapped.length * 13 > 800) {
      doc.addPage();
      y = 50;
    }
    doc.text(wrapped, 40, y);
    y += wrapped.length * 13 + 6;
  }

  doc.save(`financial-report-${r.month}.pdf`);
}
