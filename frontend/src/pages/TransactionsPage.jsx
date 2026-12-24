import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { downloadBlob, formatDate, getErrorMessage } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import TransactionModal from '../components/TransactionModal';

export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    type: 'ALL',
    categoryId: 'ALL',
    from: '',
    page: 1,
    limit: 10,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const { format } = useCurrency();

  const fetchCategories = useCallback(async () => {
    const res = await api.get('/categories');
    setCategories(res.data.data);
  }, []);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== 'ALL')
      );
      const res = await api.get('/transactions', { params });
      setItems(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCategories().catch(() => {});
  }, [fetchCategories]);

  useEffect(() => {
    const t = setTimeout(fetchTransactions, 180);
    return () => clearTimeout(t);
  }, [fetchTransactions]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      toast.success('Transaction deleted');
      fetchTransactions();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleExport = async (kind) => {
    try {
      if (kind === 'excel') {
        await downloadBlob(api, '/exports/excel', 'transactions.xlsx');
      } else {
        await downloadBlob(api, '/exports/pdf', 'expense-report.pdf');
      }
      toast.success(`Downloaded ${kind.toUpperCase()} file`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Transactions</h1>
          <p className="text-xs muted mt-0.5">{pagination.total} total records</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => handleExport('excel')} className="btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
          <button onClick={() => handleExport('pdf')} className="btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
          <button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Add transaction
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
          <input
            className="input pl-8 py-1.5 text-xs h-9"
            placeholder="Search description, category, notes..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <select
          className="input py-1.5 text-xs h-9"
          value={filters.type}
          onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
        >
          <option value="ALL">All types</option>
          <option value="EXPENSE">Expenses</option>
          <option value="INCOME">Income</option>
        </select>
        <select
          className="input py-1.5 text-xs h-9"
          value={filters.categoryId}
          onChange={(e) => setFilters({ ...filters, categoryId: e.target.value, page: 1 })}
        >
          <option value="ALL">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input py-1.5 text-xs h-9"
          value={filters.from}
          onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 1 })}
        />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading transactions..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No transactions found"
            description="Adjust your filters or add a new entry."
            action={
              <button
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="btn-primary text-xs"
              >
                Add transaction
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-[#13151a] muted border-b border-zinc-200 dark:border-[#282d37]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Description</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Method</th>
                  <th className="py-2.5 px-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 px-5 font-medium text-right w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-[#22262e]">
                {items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-zinc-50/70 dark:hover:bg-[#1c1f26]">
                    <td className="py-3 px-5">
                      <div className="font-medium">{tx.title}</div>
                      {tx.notes && <div className="muted truncate max-w-xs">{tx.notes}</div>}
                    </td>
                    <td className="py-3 px-4 muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tx.category?.colorHex || '#71717a' }} />
                        {tx.category?.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 muted">{formatDate(tx.date)}</td>
                    <td className="py-3 px-4 muted">{tx.paymentMethod}</td>
                    <td
                      className={`py-3 px-4 text-right font-medium tabular-nums ${
                        tx.type === 'INCOME' ? 'text-emerald-700 dark:text-emerald-400' : ''
                      }`}
                    >
                      {tx.type === 'INCOME' ? '+' : '-'}
                      {format(tx.amount)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setEditing(tx);
                          setModalOpen(true);
                        }}
                        aria-label="Edit"
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-[#282d37]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        aria-label="Delete"
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-5 py-3 border-t border-zinc-200 dark:border-[#282d37] flex items-center justify-between text-xs muted">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              className="btn-secondary py-1 px-2.5 text-xs"
              disabled={pagination.page <= 1}
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
            >
              Previous
            </button>
            <button
              className="btn-secondary py-1 px-2.5 text-xs"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing}
        categories={categories}
        onSaved={fetchTransactions}
      />
    </div>
  );
}
