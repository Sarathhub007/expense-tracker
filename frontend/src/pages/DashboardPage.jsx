import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { downloadBlob, formatDate, getErrorMessage } from '../utils/format';
import KpiCard from '../components/KpiCard';
import LoadingSpinner from '../components/LoadingSpinner';
import TransactionModal from '../components/TransactionModal';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const { format, currency, rates } = useCurrency();
  const { theme } = useTheme();

  const loadData = useCallback(async () => {
    try {
      const [sumRes, catRes] = await Promise.all([
        api.get('/analytics/summary'),
        api.get('/categories'),
      ]);
      setSummary(sumRes.data.data);
      setCategories(catRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load overview'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner label="Loading overview..." />;
  if (!summary) return null;

  const { kpis, monthlyTrend, categoryBreakdown, recentTransactions } = summary;
  const gridColor = theme === 'dark' ? '#282d37' : '#eceef1';
  const tickColor = theme === 'dark' ? '#9ca3af' : '#71717a';
  const incomeBarColor = theme === 'dark' ? '#e4e4e7' : '#18181b';
  const expenseBarColor = theme === 'dark' ? '#52525b' : '#cbd5e1';

  const rate = rates[currency] || 1;
  const chartTrend = monthlyTrend.map((d) => ({
    ...d,
    income: Number((d.income * rate).toFixed(2)),
    expenses: Number((d.expenses * rate).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
          <p className="text-xs muted mt-0.5">
            {new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })} summary
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadBlob(api, '/exports/excel', 'transactions.xlsx')}
            className="btn-secondary text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="w-3.5 h-3.5" />
            Add transaction
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Balance"
          value={format(kpis.allTimeBalance)}
          sub={`Net this month: ${format(kpis.balance)}`}
        />
        <KpiCard
          label="Income"
          value={format(kpis.income)}
          delta={`${kpis.incomeChange >= 0 ? '+' : ''}${kpis.incomeChange}%`}
          deltaPositive={kpis.incomeChange >= 0}
          sub="vs last month"
        />
        <KpiCard
          label="Expenses"
          value={format(kpis.expense)}
          delta={`${kpis.expenseChange >= 0 ? '+' : ''}${kpis.expenseChange}%`}
          deltaPositive={kpis.expenseChange <= 0}
          sub={`${kpis.txCount} transactions`}
        />
        <div className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium muted">Monthly budget</span>
            <span className="text-xs font-medium tabular-nums muted">{kpis.budgetUsedPercent}%</span>
          </div>
          <div className="text-xl font-semibold tabular-nums mt-2">
            {format(kpis.expense)}{' '}
            <span className="text-xs font-normal muted">/ {format(kpis.totalBudget)}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#262a33] mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                kpis.budgetUsedPercent >= 95
                  ? 'bg-red-500'
                  : 'bg-zinc-900 dark:bg-zinc-200'
              }`}
              style={{ width: `${Math.min(100, kpis.budgetUsedPercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold">Cash flow</h3>
              <p className="text-xs muted">Income and expenses over the last 6 months</p>
            </div>
            <div className="flex items-center gap-4 text-xs muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: incomeBarColor }} />
                Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: expenseBarColor }} />
                Expenses
              </span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartTrend} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: theme === 'dark' ? '#1f232b' : '#f4f4f5' }}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#17191e' : '#ffffff',
                    borderColor: gridColor,
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="income" name="Income" fill={incomeBarColor} radius={[3, 3, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill={expenseBarColor} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-semibold">By category</h3>
            <p className="text-xs muted">This month's expenses</p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs muted">
              No expenses recorded yet.
            </div>
          ) : (
            <>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={66}
                      paddingAngle={1}
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color || '#52525b'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => format(val)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-3">
                {categoryBreakdown.slice(0, 5).map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-zinc-700 dark:text-zinc-300">{cat.name}</span>
                    </div>
                    <span className="font-medium tabular-nums">{format(cat.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-[#282d37] flex items-center justify-between">
          <h3 className="text-sm font-semibold">Recent transactions</h3>
          <Link to="/transactions" className="text-xs font-medium muted hover:text-zinc-900 dark:hover:text-zinc-100">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="muted border-b border-zinc-200 dark:border-[#282d37] bg-zinc-50 dark:bg-[#13151a]">
              <tr>
                <th className="py-2.5 px-5 font-medium">Description</th>
                <th className="py-2.5 px-4 font-medium">Category</th>
                <th className="py-2.5 px-4 font-medium">Date</th>
                <th className="py-2.5 px-4 font-medium">Method</th>
                <th className="py-2.5 px-5 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-[#22262e]">
              {recentTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-zinc-50/70 dark:hover:bg-[#1c1f26]">
                  <td className="py-3 px-5 font-medium">{tx.title}</td>
                  <td className="py-3 px-4 muted">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tx.category?.colorHex || '#71717a' }} />
                      {tx.category?.name}
                    </span>
                  </td>
                  <td className="py-3 px-4 muted">{formatDate(tx.date)}</td>
                  <td className="py-3 px-4 muted">{tx.paymentMethod}</td>
                  <td
                    className={`py-3 px-5 text-right font-medium tabular-nums ${
                      tx.type === 'INCOME' ? 'text-emerald-700 dark:text-emerald-400' : ''
                    }`}
                  >
                    {tx.type === 'INCOME' ? '+' : '-'}
                    {format(tx.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        onSaved={loadData}
      />
    </div>
  );
}
