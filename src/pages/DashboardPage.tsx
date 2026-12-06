// Dashboard: the month at a glance. Every number is calculated from your
// transactions and budget for the selected month (see lib/calculations.ts).

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowRight, Gauge, PiggyBank, Plus, Sparkles, Target, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useData } from '../context/DataContext';
import { budgetAlerts, monthSummary, monthlySeries, txInMonth } from '../lib/calculations';
import { generateInsights } from '../lib/insights';
import { formatCompact, formatDate, formatMonth, formatPKR } from '../lib/format';
import { Button, Card, CardTitle, EmptyState, MonthSwitcher, PageHeader, ProgressBar, cn } from '../components/ui';
import { StatCard } from '../components/StatCard';
import { TransactionForm } from '../components/TransactionForm';
import { AccountBadge } from '../components/TransactionList';
import { CHART, ChartEmpty, MoneyTooltip, useChartColors } from '../components/charts';
import { InsightItem } from './InsightsPage';
import { BudgetAccountPanel, IncomeAccountPanel, Tabs } from '../components/AccountPanels';
import { DashboardHero } from '../components/DashboardHero';
import { GettingStarted } from '../components/GettingStarted';
import { AnimatedPKR, AnimatedPct } from '../components/AnimatedNumber';

export default function DashboardPage() {
  const { data, month, setMonth, categoryById } = useData();
  const [adding, setAdding] = useState<'income' | 'expense' | null>(null);
  const [tab, setTab] = useState<'overview' | 'budget' | 'income'>(() => {
    try {
      return (sessionStorage.getItem('pfm:dashTab') as 'overview' | 'budget' | 'income') || 'overview';
    } catch {
      return 'overview';
    }
  });
  const chooseTab = (t: typeof tab) => {
    setTab(t);
    try {
      sessionStorage.setItem('pfm:dashTab', t);
    } catch {
      /* not remembered */
    }
  };
  const colors = useChartColors();

  const s = monthSummary(data, month);
  const series = monthlySeries(data, month, 6);
  const alerts = budgetAlerts(data, month);
  const insights = generateInsights(data, month).slice(0, 3);
  const recent = txInMonth(data.transactions, month)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`Your finances for ${formatMonth(month)}`}
        actions={
          <>
            <MonthSwitcher month={month} onChange={setMonth} />
            {/* On phones the green + button at the bottom is used instead. */}
            <div className="hidden gap-2 lg:flex">
              <Button variant="secondary" icon={Plus} onClick={() => setAdding('income')}>
                Income
              </Button>
              <Button icon={Plus} onClick={() => setAdding('expense')}>
                Expense
              </Button>
            </div>
          </>
        }
      />

      <DashboardHero s={s} month={month} />
      <GettingStarted />

      <Tabs
        value={tab}
        onChange={chooseTab}
        tabs={[
          { value: 'overview', label: 'Overview' },
          { value: 'budget', label: 'Budget account' },
          { value: 'income', label: 'Income account' },
        ]}
      />

      {tab === 'budget' && <BudgetAccountPanel />}
      {tab === 'income' && <IncomeAccountPanel />}

      {tab === 'overview' && (
      <>
      <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Monthly budget"
          value={s.hasBudget ? <AnimatedPKR value={s.budget} /> : 'Not set'}
          icon={Target}
          tone="blue"
          valueClass={!s.hasBudget ? 'text-slate-400' : undefined}
          sub={!s.hasBudget ? <Link to="/budget" className="text-emerald-600 hover:underline dark:text-emerald-400">Set a budget →</Link> : 'Planned spending limit'}
        />
        <StatCard label="Total income" value={<AnimatedPKR value={s.income} />} icon={TrendingUp} tone="emerald" sub={`${s.incomeCount} income record${s.incomeCount === 1 ? '' : 's'}`} />
        <StatCard label="Total expenses" value={<AnimatedPKR value={s.expenses} />} icon={TrendingDown} tone="red" sub={`Budget ${formatPKR(s.budgetExpenses)} · Income ${formatPKR(s.incomeExpenses)}`} />
        <StatCard
          label="Remaining budget"
          value={s.hasBudget ? <AnimatedPKR value={s.remaining} /> : '—'}
          icon={Wallet}
          tone={s.hasBudget && s.remaining < 0 ? 'red' : 'violet'}
          valueClass={s.hasBudget && s.remaining < 0 ? 'text-red-600 dark:text-red-400' : undefined}
          sub={s.hasBudget ? (s.remaining < 0 ? 'Over budget' : 'Budget − budget expenses') : 'No budget set'}
        />
        <StatCard
          label="Savings this month"
          value={<AnimatedPKR value={s.savings} />}
          icon={PiggyBank}
          tone={s.savings < 0 ? 'red' : 'emerald'}
          valueClass={s.savings < 0 ? 'text-red-600 dark:text-red-400' : undefined}
          sub={s.savingsRate !== null ? `${Math.round(s.savingsRate)}% of income · income − all expenses` : 'Income − all expenses'}
        />
        <StatCard
          label="Budget usage"
          value={s.usagePct !== null ? <AnimatedPct value={s.usagePct} /> : '—'}
          icon={Gauge}
          tone={s.usagePct !== null && s.usagePct >= 90 ? 'red' : s.usagePct !== null && s.usagePct >= 75 ? 'amber' : 'slate'}
          sub={s.hasBudget ? `${formatPKR(s.budgetExpenses)} of ${formatPKR(s.budget)}` : 'Set a budget to track usage'}
        />
      </div>

      {/* Budget progress */}
      <Card className="animate-slide-up mt-4 [animation-delay:0.3s]">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-slate-500">Monthly budget consumed</p>
            <p className="text-lg font-semibold">
              {s.hasBudget ? (
                <>
                  {formatPKR(s.budgetExpenses)} <span className="text-sm font-normal text-slate-500">of {formatPKR(s.budget)}</span>
                </>
              ) : (
                'No budget set for this month'
              )}
            </p>
          </div>
          {s.hasBudget && (
            <span className={cn('text-sm font-semibold', s.usagePct! >= 100 ? 'text-red-600' : s.usagePct! >= 75 ? 'text-amber-600' : 'text-emerald-600')}>
              {s.usagePct!.toFixed(1)}%
            </span>
          )}
        </div>
        <ProgressBar pct={s.usagePct} className="h-3" />
        {alerts.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {alerts.slice(0, 4).map((a, i) => (
              <li key={i} className={cn('flex items-center gap-2 text-sm', a.level === 'warning' ? 'text-amber-700 dark:text-amber-400' : 'text-red-700 dark:text-red-400')}>
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {a.message}
              </li>
            ))}
            {alerts.length > 4 && (
              <li>
                <Link to="/budget" className="text-sm text-emerald-600 hover:underline">+{alerts.length - 4} more alerts</Link>
              </li>
            )}
          </ul>
        )}
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle subtitle="Last 6 months">Income vs expenses</CardTitle>
          <div className="h-64">
            {series.some((p) => p.income || p.expenses) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} barGap={4}>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" tick={{ fill: colors.axis, fontSize: 12 }} axisLine={false} tickLine={false} padding={{ left: 8, right: 8 }} interval="preserveStartEnd" />
                  <YAxis tickFormatter={formatCompact} tick={{ fill: colors.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
                  <Tooltip content={<MoneyTooltip />} cursor={{ fill: colors.cursor }} />
                  <Bar dataKey="income" name="Income" fill={CHART.income} radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expenses" name="Expenses" fill={CHART.expenses} radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle subtitle={formatMonth(month)}>Where your money went</CardTitle>
          {s.byCategory.length ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
              <div className="h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={s.byCategory} dataKey="amount" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} strokeWidth={0}>
                      {s.byCategory.map((c) => (
                        <Cell key={c.categoryId} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<MoneyTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2 text-sm">
                {s.byCategory.slice(0, 5).map((c) => (
                  <li key={c.categoryId} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="text-slate-500">{Math.round(c.share)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ChartEmpty text="No expenses this month." />
          )}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle action={<Link to="/transactions" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400">View all <ArrowRight className="h-3.5 w-3.5" /></Link>}>
            Recent transactions
          </CardTitle>
          {recent.length ? (
            <ul className="-mx-2 divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((t) => {
                const c = categoryById(t.categoryId);
                return (
                  <li key={t.id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-semibold text-white" style={{ background: c?.color }}>
                      {c?.name.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                        {t.title} <AccountBadge t={t} />
                      </p>
                      <p className="text-xs text-slate-500">
                        {c?.name} · {formatDate(t.date)}
                      </p>
                    </div>
                    <span className={cn('text-sm font-semibold', t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : '')}>
                      {t.type === 'income' ? '+' : '-'}
                      {formatPKR(t.amount)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Wallet} title="No transactions this month" message="Add your first income or expense to see your numbers come alive." action={<Button icon={Plus} onClick={() => setAdding('expense')}>Add expense</Button>} />
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle action={<Link to="/insights" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-600 hover:underline dark:text-emerald-400">All <ArrowRight className="h-3.5 w-3.5" /></Link>}>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-500" /> Insights
            </span>
          </CardTitle>
          <div className="space-y-2">
            {insights.map((i) => (
              <InsightItem key={i.id} insight={i} compact />
            ))}
          </div>
        </Card>
      </div>

      </>
      )}

      <TransactionForm open={adding !== null} type={adding ?? undefined} onClose={() => setAdding(null)} />
    </>
  );
}
