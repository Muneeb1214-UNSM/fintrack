// Settings: theme, categories, backup/restore, CSV export, sample data, reset.
import { useRef, useState } from 'react';
import { Database, Download, FlaskConical, Laptop, Moon, ShieldCheck, Sun, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme, type ThemeChoice } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { backupJson, downloadFile, transactionsCsv } from '../lib/exporters';
import { validateBackup } from '../lib/validation';
import { todayString } from '../lib/format';
import type { AppData } from '../types';
import { Badge, Button, Card, CardTitle, ConfirmDialog, Modal, PageHeader, PlainInput, cn } from '../components/ui';
import { CategoryManager } from '../components/CategoryManager';
import { ChangePasswordButton } from '../components/ChangePasswordButton';

export default function SettingsPage() {
  const { user, mode } = useAuth();
  const { theme, setTheme } = useTheme();
  const { data, restoreBackup, loadSampleData, removeSampleData, deleteAllData } = useData();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const sampleCount = data.transactions.filter((t) => t.isSample).length;

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return toast.error('That file is too large to be a backup from this app.');
    try {
      const parsed = validateBackup(JSON.parse(await file.text()));
      setPendingRestore(parsed);
    } catch (e) {
      toast.error(e instanceof SyntaxError ? 'Invalid backup file: not valid JSON.' : e instanceof Error ? e.message : 'Could not read file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const themes: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Laptop },
  ];

  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance, categories and your data." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Account</CardTitle>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Name</dt>
              <dd className="font-medium">{user?.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Email</dt>
              <dd className="truncate font-medium">{user?.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Storage</dt>
              <dd>{mode === 'local' ? <Badge tone="amber">This browser only</Badge> : <Badge tone="green">Supabase cloud</Badge>}</dd>
            </div>
          </dl>
          <p className="mt-4 flex gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {mode === 'local'
              ? 'Your data is stored in this browser only. Clearing browser data deletes it, so download a backup regularly. Connect Supabase (see README) for cloud storage and sign-in from any device.'
              : 'Your data is stored in Supabase. Row Level Security makes sure only your account can read or change your records.'}
          </p>
          {mode === 'supabase' && (
            <div className="mt-4">
              <ChangePasswordButton />
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>Appearance</CardTitle>
          <div className="grid grid-cols-3 gap-2">
            {themes.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors',
                  theme === value
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800',
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">Currency: Pakistani Rupee (PKR). Payment methods: Cash, JazzCash, Easypaisa, Bank, Card, Other.</p>
        </Card>

        <CategoryManager kind="expense" />
        <CategoryManager kind="income" />

        <Card>
          <CardTitle subtitle={`${data.transactions.length} transactions · ${data.budgets.length} budgets · ${data.recurring.length} recurring rules`}>
            <span className="inline-flex items-center gap-2">
              <Database className="h-4 w-4" /> Backup & export
            </span>
          </CardTitle>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button icon={Download} onClick={() => downloadFile(`fintrack-backup-${todayString()}.json`, backupJson(data), 'application/json')}>
                Download backup (JSON)
              </Button>
              <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()}>
                Restore backup
              </Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
            <Button
              variant="secondary"
              icon={Download}
              disabled={!data.transactions.length}
              onClick={() => downloadFile(`transactions-${todayString()}.csv`, transactionsCsv(data.transactions, data.categories), 'text/csv;charset=utf-8')}
            >
              Export all transactions (CSV)
            </Button>
            <p className="text-xs text-slate-500">
              A backup contains everything: categories, transactions, budgets and recurring rules. Restoring replaces your current data with the backup's contents.
            </p>
          </div>
        </Card>

        <Card>
          <CardTitle>
            <span className="inline-flex items-center gap-2">
              <FlaskConical className="h-4 w-4" /> Sample data
            </span>
          </CardTitle>
          <p className="mb-3 text-sm text-slate-600 dark:text-slate-400">
            Load 3 months of example transactions to explore the app. They are marked <Badge tone="violet">Sample</Badge> and can be removed in one click without touching your own records.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={loadSampleData} disabled={sampleCount > 0}>
              Load sample data
            </Button>
            <Button variant="secondary" onClick={removeSampleData} disabled={sampleCount === 0}>
              Remove sample data{sampleCount ? ` (${sampleCount})` : ''}
            </Button>
          </div>
        </Card>

        <Card className="border-red-200 lg:col-span-2 dark:border-red-900/60">
          <CardTitle subtitle="Permanently delete all transactions, budgets, recurring rules and custom categories. Default categories are recreated.">
            <span className="text-red-600">Danger zone</span>
          </CardTitle>
          <Button variant="danger" icon={Trash2} onClick={() => setConfirmDelete(true)}>
            Delete all my data
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={!!pendingRestore}
        title="Restore this backup?"
        danger={false}
        confirmLabel="Replace my data"
        message={
          pendingRestore && (
            <>
              The backup contains <strong>{pendingRestore.transactions.length}</strong> transactions, <strong>{pendingRestore.budgets.length}</strong> budgets,{' '}
              <strong>{pendingRestore.recurring.length}</strong> recurring rules and <strong>{pendingRestore.categories.length}</strong> categories.
              <br />
              <br />
              Your current data will be <strong>replaced</strong>. Download a backup of your current data first if you might need it.
            </>
          )
        }
        onCancel={() => setPendingRestore(null)}
        onConfirm={async () => {
          const d = pendingRestore;
          setPendingRestore(null);
          if (d) await restoreBackup(d);
        }}
      />

      <Modal
        open={confirmDelete}
        onClose={() => {
          setConfirmDelete(false);
          setDeleteText('');
        }}
        title="Delete all data?"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This permanently deletes <strong>{data.transactions.length}</strong> transactions, all budgets and recurring rules. It cannot be undone. Type <strong>DELETE</strong> to confirm.
        </p>
        <PlainInput className="mt-4" value={deleteText} onChange={(e) => setDeleteText(e.target.value)} placeholder="DELETE" aria-label="Type DELETE to confirm" />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={deleteText !== 'DELETE'}
            onClick={async () => {
              setConfirmDelete(false);
              setDeleteText('');
              await deleteAllData();
            }}
          >
            Delete everything
          </Button>
        </div>
      </Modal>
    </>
  );
}
