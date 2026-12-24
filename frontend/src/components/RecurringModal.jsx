import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import api from '../api/client';
import { getErrorMessage } from '../utils/format';

export default function RecurringModal({ open, onClose, categories, onSaved }) {
  const [form, setForm] = useState({
    title: '',
    type: 'EXPENSE',
    categoryId: '',
    amount: '',
    frequency: 'MONTHLY',
    nextDueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    reminderDays: 3,
  });
  const [saving, setSaving] = useState(false);

  const filteredCats = categories.filter((c) => c.type === form.type);

  useEffect(() => {
    if (!open) return;
    const first = categories.find((c) => c.type === 'EXPENSE');
    setForm((prev) => ({
      ...prev,
      title: '',
      amount: '',
      categoryId: first?.id || '',
    }));
  }, [open, categories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/recurring', {
        ...form,
        amount: Number(form.amount),
        reminderDays: Number(form.reminderDays),
      });
      toast.success('Recurring item added');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New recurring item">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input
            required
            autoFocus
            className="input"
            placeholder="Rent, internet, salary..."
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Type</label>
            <select
              className="input"
              value={form.type}
              onChange={(e) => {
                const t = e.target.value;
                const first = categories.find((c) => c.type === t);
                setForm({ ...form, type: t, categoryId: first?.id || '' });
              }}
            >
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
          </div>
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
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Frequency</label>
            <select
              className="input"
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
            >
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Next due date</label>
            <input
              required
              type="date"
              className="input"
              value={form.nextDueDate}
              onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Remind days before</label>
            <input
              required
              type="number"
              min="0"
              max="30"
              className="input"
              value={form.reminderDays}
              onChange={(e) => setForm({ ...form, reminderDays: e.target.value })}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-[#242832]">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
