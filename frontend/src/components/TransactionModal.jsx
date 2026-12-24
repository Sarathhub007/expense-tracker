import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import api from '../api/client';
import { PAYMENT_METHODS, getErrorMessage } from '../utils/format';

export default function TransactionModal({ open, onClose, initial, categories, onSaved }) {
  const [form, setForm] = useState({
    type: 'EXPENSE',
    title: '',
    amount: '',
    categoryId: '',
    paymentMethod: 'UPI',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const filteredCats = categories.filter((c) => c.type === form.type);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        type: initial.type,
        title: initial.title,
        amount: String(initial.amount),
        categoryId: initial.categoryId,
        paymentMethod: initial.paymentMethod || 'UPI',
        date: new Date(initial.date).toISOString().slice(0, 10),
        notes: initial.notes || '',
      });
    } else {
      const firstExp = categories.find((c) => c.type === 'EXPENSE');
      setForm({
        type: 'EXPENSE',
        title: '',
        amount: '',
        categoryId: firstExp?.id || '',
        paymentMethod: 'UPI',
        date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
    }
  }, [open, initial, categories]);

  const setType = (type) => {
    const first = categories.find((c) => c.type === type);
    setForm((prev) => ({ ...prev, type, categoryId: first?.id || '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount), currency: 'USD' };
      if (initial) {
        await api.put(`/transactions/${initial.id}`, payload);
        toast.success('Transaction updated');
      } else {
        await api.post('/transactions', payload);
        toast.success('Transaction added');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit transaction' : 'New transaction'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-zinc-100 dark:bg-[#111318] border border-zinc-200 dark:border-[#282d37]">
          {['EXPENSE', 'INCOME'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`py-1.5 rounded text-xs font-medium transition ${
                form.type === t
                  ? 'bg-white dark:bg-[#22262e] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              {t === 'EXPENSE' ? 'Expense' : 'Income'}
            </button>
          ))}
        </div>

        <div>
          <label className="label">Description</label>
          <input
            required
            autoFocus
            className="input"
            placeholder="Groceries, rent, salary..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Amount (USD)</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              className="input tabular-nums"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Date</label>
            <input
              required
              type="date"
              className="input"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Category</label>
            <select
              required
              className="input"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            >
              {filteredCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Payment method</label>
            <select
              className="input"
              value={form.paymentMethod}
              onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Notes</label>
          <input
            className="input"
            placeholder="Optional note"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-[#242832]">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : initial ? 'Save' : 'Add transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
