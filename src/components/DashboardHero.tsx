// Colourful summary card at the top of the dashboard.
import { ArrowDownRight, ArrowUpRight, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { MonthSummary } from '../lib/calculations';
import { formatMonth, formatPKR } from '../lib/format';
import { AnimatedPKR, useCountUp } from './AnimatedNumber';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Circular progress ring for budget usage. */
function Ring({ pct }: { pct: number | null }) {
  const v = useCountUp(Math.min(100, Math.max(0, pct ?? 0)));
  const r = 30;
  const c = 2 * Math.PI * r;
  const over = (pct ?? 0) >= 100;
  return (
    <div className="relative h-20 w-20 shrink-0">
      <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="rgb(255 255 255 / 0.2)" strokeWidth="7" />
        {pct !== null && (
          <circle
            cx="36" cy="36" r={r} fill="none" strokeWidth="7" strokeLinecap="round"
            stroke={over ? '#fecaca' : (pct ?? 0) >= 75 ? '#fde68a' : '#ffffff'}
            strokeDasharray={c} strokeDashoffset={c - (c * v) / 100}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-sm font-bold">{pct === null ? '—' : `${Math.round(v)}%`}</span>
        <span className="text-[9px] uppercase tracking-wide text-white/70">budget</span>
      </div>
    </div>
  );
}

export function DashboardHero({ s, month }: { s: MonthSummary; month: string }) {
  const { user } = useAuth();
  const first = user?.name.split(' ')[0] ?? '';
  return (
    <div className="animate-scale-in relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 p-5 text-white shadow-xl shadow-emerald-700/20 sm:p-7">
      {/* decorative shapes */}
      <div className="animate-float pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10" />
      <div className="animate-float pointer-events-none absolute -bottom-16 right-24 h-36 w-36 rounded-full bg-white/10 [animation-delay:-3s]" />
      <div className="pointer-events-none absolute -left-8 bottom-0 h-24 w-24 rounded-full bg-cyan-300/20 blur-2xl" />

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-white/80">
            {greeting()}{first ? `, ${first}` : ''} 👋
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-white/70">
            <Wallet className="h-3.5 w-3.5" /> Balance · {formatMonth(month)}
          </p>
          <p className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            <AnimatedPKR value={s.savings} />
          </p>
          <p className="mt-1 text-xs text-white/70">Income − all expenses this month</p>
        </div>
        <Ring pct={s.usagePct} />
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
          <p className="flex items-center gap-1 text-xs text-white/80">
            <ArrowUpRight className="h-3.5 w-3.5" /> Income
          </p>
          <p className="mt-0.5 truncate font-semibold">
            <AnimatedPKR value={s.income} />
          </p>
        </div>
        <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
          <p className="flex items-center gap-1 text-xs text-white/80">
            <ArrowDownRight className="h-3.5 w-3.5" /> Expenses
          </p>
          <p className="mt-0.5 truncate font-semibold">
            <AnimatedPKR value={s.expenses} />
          </p>
        </div>
      </div>
      {s.hasBudget && (
        <p className="relative mt-3 text-xs text-white/80">
          {s.remaining >= 0 ? `${formatPKR(s.remaining)} left in your budget` : `${formatPKR(Math.abs(s.remaining))} over budget`}
        </p>
      )}
    </div>
  );
}
