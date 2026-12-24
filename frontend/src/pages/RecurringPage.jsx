import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { formatDate, getErrorMessage } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import RecurringModal from '../components/RecurringModal';

export default function RecurringPage() {
  const [rules, setRules] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const { format } = useCurrency();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rRes, cRes] = await Promise.all([api.get('/recurring'), api.get('/categories')]);
      setRules(rRes.data.data);
      setCategories(cRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (rule) => {
    try {
      await api.put(`/recurring/${rule.id}`, { active: !rule.active });
      toast.success(rule.active ? 'Paused' : 'Resumed');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeRule = async (id) => {
    try {
      await api.delete(`/recurring/${id}`);
      toast.success('Deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const triggerCheck = async () => {
    try {
      const res = await api.post('/recurring/trigger-reminders');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Recurring</h1>
          <p className="text-xs muted mt-0.5">Scheduled bills and income with email reminders</p>
        </div>
        <div className="flex gap-2">
          <button onClick={triggerCheck} className="btn-secondary text-xs">
            Send reminders
          </button>
          <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
            <Plus className="w-3.5 h-3.5" /> Add item
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading recurring items..." />
      ) : rules.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No recurring items"
            description="Track rent, subscriptions, or regular paychecks."
            action={
              <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
                Add item
              </button>
            }
          />
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-[#13151a] muted border-b border-zinc-200 dark:border-[#282d37]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Name</th>
                  <th className="py-2.5 px-4 font-medium">Frequency</th>
                  <th className="py-2.5 px-4 font-medium">Next due</th>
                  <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 px-4 font-medium text-right">Status</th>
                  <th className="py-2.5 px-5 font-medium text-right w-14"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-[#22262e]">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-zinc-50/70 dark:hover:bg-[#1c1f26]">
                    <td className="py-3 px-5">
                      <div className="font-medium">{r.title}</div>
                      <div className="muted">{r.category?.name}</div>
                    </td>
                    <td className="py-3 px-4 muted capitalize">{r.frequency.toLowerCase()}</td>
                    <td className="py-3 px-4 muted">
                      {formatDate(r.nextDueDate)}
                      <span className="block text-[11px]">{r.reminderDays}d reminder</span>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-medium tabular-nums ${
                        r.type === 'INCOME' ? 'text-emerald-700 dark:text-emerald-400' : ''
                      }`}
                    >
                      {r.type === 'INCOME' ? '+' : '-'}
                      {format(r.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => toggleActive(r)}
                        className={`px-2 py-0.5 rounded border text-xs font-medium transition ${
                          r.active
                            ? 'border-zinc-300 dark:border-zinc-600 text-zinc-800 dark:text-zinc-200'
                            : 'border-zinc-200 dark:border-zinc-800 muted'
                        }`}
                      >
                        {r.active ? 'Active' : 'Paused'}
                      </button>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        onClick={() => removeRule(r.id)}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RecurringModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        categories={categories}
        onSaved={load}
      />
    </div>
  );
}
