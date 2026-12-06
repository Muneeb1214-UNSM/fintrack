// Analytics: interactive charts built from your real transactions.
import { useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import { dailySeries, monthSummary, monthlySeries, weekdaySeries, weeklySeries } from '../lib/calculations';
import { addMonths, formatCompact, formatMonth, formatPKR, monthOf, sumAmounts } from '../lib/format';
import { Card, CardTitle, MonthSwitcher, PageHeader, PlainSelect, cn } from '../components/ui';
import { CHART, ChartEmpty, MoneyTooltip, useChartColors } from '../components/charts';

export default function AnalyticsPage() {
  const { data, month, setMonth, categoryById } = useData();
  const [range, setRange] = useState(6);
  const [patternView, setPatternView] = useState<'weekday' | 'week'>('weekday');
  const colors = useChartColors();

  const series = monthlySeries(data, month, range);
  const hasSeries = series.some((p) => p.income || p.expenses);
  const s = monthSummary(data, month);
  const daily = dailySeries(data, month);
  const pattern = patternView === 'weekday' ? weekdaySeries(data, month) : weeklySeries(data, month);
  const hasDaily = daily.some((d) => d.amount > 0);

  // Highest spending categories across the selected range.
  const startMonth = addMonths(month, -(range - 1));
  const rangeExpenses = data.transactions.filter((t) => t.type === 'expense' && monthOf(t.date) >= startMonth && monthOf(t.date) <= month);
  const byCat = new Map<string, number[]>();
  for (const t of rangeExpenses) byCat.set(t.categoryId, [...(byCat.get(t.categoryId) ?? []), t.amount]);
  const topCats = [...byCat.entries()]
    .map(([id, a]) => ({ name: categoryById(id)?.name ?? 'Unknown', color: categoryById(id)?.color ?? '#64748b', amount: sumAmounts(a) }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  const axis = { tick: { fill: colors.axis, fontSize: 12 }, axisLine: false, tickLine: false } as const;
  const avgSpend = series.length ? sumAmounts(series.map((p) => p.expenses)) / series.length : 0;

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Understand your spending habits over time."
        actions={
          <>
            <PlainSelect value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-auto" aria-label="Time range">
              <option value={3}>Last 3 months</option>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
            </PlainSelect>
            <MonthSwitcher month={month} onChange={setMonth} />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle subtitle={`${formatMonth(series[0].month, 'short')} – ${formatMonth(month, 'short')}`}>Income vs expenses</CardTitle>
          <div className="h-72">
            {hasSeries ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" {...axis} />
                  <YAxis tickFormatter={formatCompact} {...axis} width={44} />
                  <Tooltip content={<MoneyTooltip />} cursor={{ fill: colors.cursor }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="income" name="Income" fill={CHART.income} radius={[6, 6, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="expenses" name="Expenses" fill={CHART.expenses} radius={[6, 6, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </Card>

        <Card>
          <CardTitle subtitle={`Average ${formatPKR(Math.round(avgSpend))} per month`}>Monthly spending trend</CardTitle>
          <div className="h-72">
            {hasSeries ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" {...axis} />
                  <YAxis tickFormatter={formatCompact} {...axis} width={44} />
                  <Tooltip content={<MoneyTooltip />} />
                  <ReferenceLine y={avgSpend} stroke={colors.axis} strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="expenses" name="Expenses" stroke={CHART.expenses} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </Card>

        <Card>
          <CardTitle subtitle="Income − expenses each month">Savings trend</CardTitle>
          <div className="h-72">
            {hasSeries ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <defs>
                    <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART.savings} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={CHART.savings} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" {...axis} />
                  <YAxis tickFormatter={formatCompact} {...axis} width={44} />
                  <Tooltip content={<MoneyTooltip />} />
                  <ReferenceLine y={0} stroke={colors.axis} />
                  <Area type="monotone" dataKey="savings" name="Savings" stroke={CHART.savings} strokeWidth={2.5} fill="url(#savingsFill)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </Card>

        <Card>
          <CardTitle subtitle={formatMonth(month)}>Expenses by category</CardTitle>
          {s.byCategory.length ? (
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="h-60 w-60 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={s.byCategory} dataKey="amount" nameKey="name" innerRadius="55%" outerRadius="100%" paddingAngle={2} strokeWidth={0}>
                      {s.byCategory.map((c) => (
                        <Cell key={c.categoryId} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<MoneyTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-1.5 text-sm">
                {s.byCategory.map((c) => (
                  <li key={c.categoryId} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                    <span className="flex-1 truncate">{c.name}</span>
                    <span className="font-medium">{formatPKR(c.amount)}</span>
                    <span className="w-10 text-right text-slate-500">{Math.round(c.share)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ChartEmpty text="No expenses this month." />
          )}
        </Card>

        <Card>
          <CardTitle subtitle={`Total over the last ${range} months`}>Highest spending categories</CardTitle>
          <div className="h-72">
            {topCats.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCats} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid horizontal={false} stroke={colors.grid} />
                  <XAxis type="number" tickFormatter={formatCompact} {...axis} />
                  <YAxis type="category" dataKey="name" {...axis} width={110} />
                  <Tooltip content={<MoneyTooltip />} cursor={{ fill: colors.cursor }} />
                  <Bar dataKey="amount" name="Spent" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {topCats.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty />
            )}
          </div>
        </Card>

        <Card>
          <CardTitle subtitle={`${formatMonth(month)} · average ${formatPKR(s.avgDailySpending)} per day`}>Daily spending</CardTitle>
          <div className="h-72">
            {hasDaily ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily}>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" {...axis} interval="preserveStartEnd" minTickGap={8} />
                  <YAxis tickFormatter={formatCompact} {...axis} width={44} />
                  <Tooltip content={<MoneyTooltip />} cursor={{ fill: colors.cursor }} />
                  <ReferenceLine y={s.avgDailySpending} stroke={CHART.savings} strokeDasharray="4 4" />
                  <Bar dataKey="amount" name="Spent" fill={CHART.neutral} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty text="No expenses this month." />
            )}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardTitle
            subtitle={formatMonth(month)}
            action={
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
                {(['weekday', 'week'] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setPatternView(v)}
                    className={cn('rounded-md px-3 py-1 font-medium', patternView === v ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-500')}
                  >
                    {v === 'weekday' ? 'By weekday' : 'By week'}
                  </button>
                ))}
              </div>
            }
          >
            Weekly spending pattern
          </CardTitle>
          <div className="h-64">
            {hasDaily ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pattern}>
                  <CartesianGrid vertical={false} stroke={colors.grid} />
                  <XAxis dataKey="label" {...axis} />
                  <YAxis tickFormatter={formatCompact} {...axis} width={44} />
                  <Tooltip content={<MoneyTooltip />} cursor={{ fill: colors.cursor }} />
                  <Bar dataKey="amount" name="Spent" fill={CHART.savings} radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmpty text="No expenses this month." />
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
