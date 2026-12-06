// Checklist on the dashboard for new users. Each step ticks itself off
// when it is really done (e.g. a budget exists), and the card disappears
// once everything is done or the user hides it.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Check, ChevronRight, PiggyBank, Rocket, Smartphone, TrendingDown, TrendingUp, X, type LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { budgetFor } from '../lib/calculations';
import { currentMonth } from '../lib/format';
import { STEPS, UI, useGuideLang, type Step } from '../lib/guide';
import { cn } from './ui';
import { TransactionForm } from './TransactionForm';
import { LangToggle } from './LangToggle';

const ICONS: Record<Step['id'], LucideIcon> = {
  budget: PiggyBank,
  income: TrendingUp,
  expense: TrendingDown,
  install: Smartphone,
  help: BookOpen,
};

const flag = (k: string) => {
  try {
    return !!localStorage.getItem(k);
  } catch {
    return false;
  }
};
const isInstalled = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function GettingStarted() {
  const { user } = useAuth();
  const { data } = useData();
  const [lang] = useGuideLang();
  const nav = useNavigate();
  const hideKey = `pfm:gsHidden:${user?.id}`;
  const [hidden, setHidden] = useState(() => flag(hideKey));
  const [adding, setAdding] = useState<'income' | 'expense' | null>(null);

  const done: Record<Step['id'], boolean> = {
    budget: (budgetFor(data.budgets, currentMonth())?.total ?? 0) > 0,
    income: data.transactions.some((t) => t.type === 'income'),
    expense: data.transactions.some((t) => t.type === 'expense'),
    install: isInstalled() || flag('pfm:installSeen'),
    help: flag('pfm:helpVisited'),
  };
  const count = Object.values(done).filter(Boolean).length;
  if (hidden || count === STEPS.length) return null;

  const run = (id: Step['id']) => {
    if (id === 'budget') nav('/budget');
    if (id === 'income') setAdding('income');
    if (id === 'expense') setAdding('expense');
    if (id === 'install') {
      try {
        localStorage.setItem('pfm:installSeen', '1');
      } catch {
        /* ignore */
      }
      nav('/help?topic=install');
    }
    if (id === 'help') nav('/help');
  };

  return (
    <div className="animate-slide-up mb-5 overflow-hidden rounded-3xl border border-emerald-200/70 bg-white/90 shadow-sm backdrop-blur dark:border-emerald-900/60 dark:bg-slate-900/90">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-3">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 p-2.5 text-white shadow-md shadow-orange-500/30">
            <Rocket className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-semibold">{UI.gsTitle[lang]}</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{UI.gsSub[lang]}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LangToggle />
          <button
            onClick={() => {
              try {
                localStorage.setItem(hideKey, '1');
              } catch {
                /* ignore */
              }
              setHidden(true);
            }}
            aria-label={UI.hide[lang]}
            title={UI.hide[lang]}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="px-5">
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-700" style={{ width: `${(count / STEPS.length) * 100}%` }} />
          </div>
          <span className="text-xs font-medium text-slate-500">
            {count}/{STEPS.length} {UI.gsDone[lang]}
          </span>
        </div>
      </div>

      <ul className="stagger grid gap-2 p-5 pt-4 sm:grid-cols-2 xl:grid-cols-5">
        {STEPS.map((s) => {
          const Icon = ICONS[s.id];
          const ok = done[s.id];
          return (
            <li key={s.id}>
              <button
                onClick={() => !ok && run(s.id)}
                disabled={ok}
                className={cn(
                  'flex h-full w-full items-center gap-3 rounded-2xl border p-3 text-left transition-all',
                  ok
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/40'
                    : 'lift border-slate-200 bg-white active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900',
                )}
              >
                <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all', ok ? 'animate-pop bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800')}>
                  {ok ? <Check className="h-5 w-5" /> : <Icon className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-sm font-medium', ok && 'text-emerald-800 line-through decoration-emerald-400/60 dark:text-emerald-300')}>{s.title[lang]}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{s.text[lang]}</span>
                </span>
                {!ok && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
              </button>
            </li>
          );
        })}
      </ul>
      <TransactionForm open={adding !== null} type={adding ?? undefined} onClose={() => setAdding(null)} />
    </div>
  );
}
