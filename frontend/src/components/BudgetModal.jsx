import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import api from '../api/client';
import { getErrorMessage } from '../utils/format';

export default function BudgetModal({ open, onClose, categories, month, year, initial, onSaved }) {
  const expenseCats = categories.filter((c) => c.type === 'EXPENSE');
  const [categoryId, setCategoryId] = useState('');
  const [limitAmount, setLimitAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setCategoryId(initial.categoryId);
      setLimitAmount(String(initial.limitAmount));
    } else {
      setCategoryId(expenseCats[0]?.id || '');
      setLimitAmount('');
    }
  }, [open, initial]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/budgets', {
        categoryId,
        limitAmount: Number(limitAmount),
        month,
        year,
      });
      toast.success('Budget saved');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial ? 'Edit budget' : 'New budget'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Category</label>
          <select
            required
            className="input"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={Boolean(initial)}
          >
            {expenseCats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Monthly limit (USD)</label>
          <input
            required
            autoFocus
            type="number"
            min="1"
            step="0.01"
            className="input tabular-nums"
            placeholder="500.00"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-[#242832]">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : 'Save budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
