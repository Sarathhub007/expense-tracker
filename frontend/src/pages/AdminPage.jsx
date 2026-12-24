import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { formatDate, getErrorMessage } from '../utils/format';
import KpiCard from '../components/KpiCard';
import LoadingSpinner from '../components/LoadingSpinner';

export default function AdminPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { format } = useCurrency();

  const load = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setData(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleUser = async (id) => {
    try {
      const res = await api.patch(`/admin/users/${id}/toggle`);
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading admin overview..." />;
  if (!data) return null;

  const { stats, users } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Admin</h1>
        <p className="text-xs muted mt-0.5">Users and platform activity</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Users" value={stats.totalUsers} />
        <KpiCard label="Pro plans" value={stats.proUsers} />
        <KpiCard label="Transactions" value={stats.totalTransactions} />
        <KpiCard label="Tracked volume" value={format(stats.totalVolume)} />
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-[#282d37]">
          <h3 className="text-sm font-semibold">Accounts</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-[#13151a] muted border-b border-zinc-200 dark:border-[#282d37]">
              <tr>
                <th className="py-2.5 px-5 font-medium">User</th>
                <th className="py-2.5 px-4 font-medium">Role</th>
                <th className="py-2.5 px-4 font-medium">Plan</th>
                <th className="py-2.5 px-4 font-medium">Records</th>
                <th className="py-2.5 px-4 font-medium">Joined</th>
                <th className="py-2.5 px-5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-[#22262e]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-50/70 dark:hover:bg-[#1c1f26]">
                  <td className="py-3 px-5">
                    <div className="font-medium">{u.name}</div>
                    <div className="muted">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 muted capitalize">{u.role.toLowerCase()}</td>
                  <td className="py-3 px-4 muted capitalize">{u.plan.toLowerCase()}</td>
                  <td className="py-3 px-4 muted">{u._count.transactions}</td>
                  <td className="py-3 px-4 muted">{formatDate(u.createdAt)}</td>
                  <td className="py-3 px-5 text-right">
                    <button
                      onClick={() => toggleUser(u.id)}
                      className={`px-2 py-0.5 rounded border text-xs font-medium ${
                        u.isActive
                          ? 'border-zinc-300 dark:border-zinc-600'
                          : 'border-red-300 dark:border-red-800 text-red-600 dark:text-red-400'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
