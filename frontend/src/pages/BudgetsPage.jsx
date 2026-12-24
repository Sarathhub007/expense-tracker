import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { getErrorMessage } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import BudgetModal from '../components/BudgetModal';

export default function BudgetsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { format } = useCurrency();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        api.get(`/budgets?month=${month}&year=${year}`),
        api.get('/categories'),
      ]);
      setData(bRes.data.data);
      setCategories(cRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/budgets/${id}`);
      toast.success('Budget deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Budgets</h1>
          <p className="text-xs muted mt-0.5">Monthly spending limits by category</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            className="input w-auto h-9 py-1 text-xs"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(year, i).toLocaleString('en-US', { month: 'long' })} {year}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> New budget
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading budgets..." />
      ) : (
        <>
          <div className="card p-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <div className="text-xs muted">Total budget</div>
              <div className="text-2xl font-semibold tabular-nums mt-1">
                {format(data?.summary?.totalLimit || 0)}
              </div>
            </div>
            <div>
              <div className="text-xs muted">Spent</div>
              <div className="text-2xl font-semibold tabular-nums mt-1">
                {format(data?.summary?.totalSpent || 0)}{' '}
                <span className="text-xs font-normal muted">
                  ({data?.summary?.percentUsed || 0}%)
                </span>
              </div>
            </div>
            <div>
              <div className="text-xs muted">Remaining</div>
              <div className="text-2xl font-semibold tabular-nums mt-1 text-emerald-700 dark:text-emerald-400">
                {format(data?.summary?.remaining || 0)}
              </div>
            </div>
          </div>

          {!data?.budgets?.length ? (
            <div className="card">
              <EmptyState
                title="No budgets for this month"
                description="Add a monthly limit for any expense category."
                action={
                  <button
                    onClick={() => {
                      setEditing(null);
                      setModalOpen(true);
                    }}
                    className="btn-primary text-xs"
                  >
                    New budget
                  </button>
                }
              />
            </div>
          ) : (
            <div className="card divide-y divide-zinc-100 dark:divide-[#22262e]">
              {data.budgets.map((b) => {
                const pct = b.percentUsed;
                return (
                  <div key={b.id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="sm:w-44 flex items-center gap-2.5 shrink-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: b.category?.colorHex || '#71717a' }}
                      />
                      <span className="text-sm font-medium">{b.category?.name}</span>
                    </div>

                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="tabular-nums font-medium">
                          {format(b.spent)}{' '}
                          <span className="muted font-normal">of {format(b.limitAmount)}</span>
                        </span>
                        <span
                          className={`tabular-nums ${
                            pct >= 100
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : pct >= 80
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'muted'
                          }`}
                        >
                          {b.overBy > 0 ? `${format(b.overBy)} over` : `${pct}%`}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#262a33] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 100
                              ? 'bg-red-500'
                              : pct >= 80
                                ? 'bg-amber-500'
                                : 'bg-zinc-900 dark:bg-zinc-200'
                          }`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1 justify-end sm:w-20 shrink-0">
                      <button
                        onClick={() => {
                          setEditing(b);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-[#282d37]"
                        aria-label="Edit budget"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                        aria-label="Delete budget"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <BudgetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        month={month}
        year={year}
        initial={editing}
        onSaved={load}
      />
    </div>
  );
}
