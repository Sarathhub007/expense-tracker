import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { CURRENCY_META, getErrorMessage } from '../utils/format';

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const { changeCurrency } = useCurrency();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: user?.name || '',
    preferredCurrency: user?.preferredCurrency || 'USD',
    reportSchedule: user?.reportSchedule || 'MONTHLY',
    emailAlerts: user?.emailAlerts ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/users/me', form);
      setUser(res.data.data);
      changeCurrency(form.preferredCurrency);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('avatar', file);
    setUploading(true);
    try {
      const res = await api.post('/users/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUser(res.data.data.user);
      toast.success('Photo updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
        <p className="text-xs muted mt-0.5">Profile details and notification preferences</p>
      </div>

      <div className="card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="w-14 h-14 rounded-full object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-zinc-200 dark:bg-[#282d37] text-zinc-700 dark:text-zinc-200 flex items-center justify-center text-base font-semibold">
              {initials}
            </div>
          )}
          <div>
            <div className="text-sm font-semibold">{user?.name}</div>
            <div className="text-xs muted">{user?.email}</div>
          </div>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleAvatarUpload}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="btn-secondary text-xs"
          >
            {uploading ? 'Uploading...' : 'Change photo'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="card p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Full name</label>
            <input
              required
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Default currency</label>
            <select
              className="input"
              value={form.preferredCurrency}
              onChange={(e) => setForm({ ...form, preferredCurrency: e.target.value })}
            >
              {Object.entries(CURRENCY_META).map(([code, m]) => (
                <option key={code} value={code}>
                  {code} — {m.name} ({m.symbol})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Email report frequency</label>
            <select
              className="input"
              value={form.reportSchedule}
              onChange={(e) => setForm({ ...form, reportSchedule: e.target.value })}
            >
              <option value="MONTHLY">Monthly summary</option>
              <option value="WEEKLY">Weekly summary</option>
              <option value="NONE">Off</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.emailAlerts}
            onChange={(e) => setForm({ ...form, emailAlerts: e.target.checked })}
            className="w-4 h-4 accent-zinc-900 dark:accent-zinc-100 rounded"
          />
          <span>Email me when a budget nears its limit or a recurring bill is due</span>
        </label>

        <div className="pt-4 border-t border-zinc-200 dark:border-[#282d37] flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary text-xs">
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
