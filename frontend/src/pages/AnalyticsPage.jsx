import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { getErrorMessage } from '../utils/format';
import KpiCard from '../components/KpiCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { format, currency, rates } = useCurrency();
  const { theme } = useTheme();

  useEffect(() => {
    api
      .get('/analytics/summary')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading reports..." />;
  if (!data) return null;

  const { kpis, monthlyTrend, categoryBreakdown, paymentBreakdown } = data;
  const gridColor = theme === 'dark' ? '#282d37' : '#eceef1';
  const tickColor = theme === 'dark' ? '#9ca3af' : '#71717a';
  const primaryLine = theme === 'dark' ? '#e4e4e7' : '#18181b';
  const secondaryLine = theme === 'dark' ? '#71717a' : '#94a3b8';
  const rate = rates[currency] || 1;
  const trend = monthlyTrend.map((d) => ({
    ...d,
    savings: Number((d.savings * rate).toFixed(2)),
    expenses: Number((d.expenses * rate).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Reports</h1>
        <p className="text-xs muted mt-0.5">Trends across categories and payment methods</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Average daily spend" value={format(kpis.avgDailySpend)} sub="Month to date" />
        <KpiCard label="Savings rate" value={`${kpis.savingsRate}%`} sub="Of monthly income" />
        <KpiCard
          label="Largest category"
          value={categoryBreakdown[0]?.name || '—'}
          sub={categoryBreakdown[0] ? format(categoryBreakdown[0].value) : 'No expenses yet'}
        />
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-1">Savings vs expenses</h3>
        <p className="text-xs muted mb-4">Last 6 months</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#17191e' : '#fff',
                  borderColor: gridColor,
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Area type="monotone" dataKey="savings" name="Net savings" stroke={primaryLine} strokeWidth={2} fill={primaryLine} fillOpacity={0.08} />
              <Area type="monotone" dataKey="expenses" name="Expenses" stroke={secondaryLine} strokeWidth={2} fill={secondaryLine} fillOpacity={0.08} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">Spending by category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} width={90} />
                <Tooltip formatter={(val) => format(val)} />
                <Bar dataKey="value" radius={[0, 3, 3, 0]}>
                  {categoryBreakdown.map((c) => (
                    <Cell key={c.name} fill={c.color || '#52525b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold mb-4">By payment method</h3>
          <div className="space-y-4">
            {paymentBreakdown.length === 0 ? (
              <p className="text-xs muted py-8 text-center">No expenses yet</p>
            ) : (
              paymentBreakdown.map((m) => {
                const max = paymentBreakdown[0].value || 1;
                return (
                  <div key={m.name}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span>{m.name}</span>
                      <span className="font-medium tabular-nums">{format(m.value)}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#262a33] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-zinc-900 dark:bg-zinc-200"
                        style={{ width: `${(m.value / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
