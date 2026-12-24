import { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate, getErrorMessage } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';

export default function BillingPage() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const { refreshUser } = useAuth();

  const load = useCallback(async () => {
    try {
      const res = await api.get('/subscriptions/status');
      setStatus(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpgrade = async () => {
    setPaying(true);
    try {
      const orderRes = await api.post('/subscriptions/create-order');
      const order = orderRes.data.data;

      if (order.isSandbox) {
        const verifyRes = await api.post('/subscriptions/verify', {
          razorpay_order_id: order.orderId,
          razorpay_payment_id: `pay_test_${Date.now()}`,
          razorpay_signature: 'sandbox_verified',
        });
        toast.success('Pro plan activated');
        await refreshUser();
        await load();
        return verifyRes;
      }

      if (!window.Razorpay) {
        toast.error('Payment script unavailable.');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Expense Tracker Pro',
        description: 'Monthly subscription',
        order_id: order.orderId,
        handler: async (response) => {
          await api.post('/subscriptions/verify', response);
          toast.success('Pro plan activated');
          await refreshUser();
          await load();
        },
        theme: { color: '#18181b' },
      });
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading billing..." />;

  const isPro = status?.plan === 'PRO';

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Billing</h1>
        <p className="text-xs muted mt-0.5">
          Manage your plan and invoices{!status?.razorpayConfigured ? ' (test billing mode)' : ''}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-6 flex flex-col">
          <div className="text-sm font-semibold">Free</div>
          <div className="text-2xl font-semibold tabular-nums mt-2">
            ₹0 <span className="text-xs font-normal muted">/ month</span>
          </div>
          <p className="text-xs muted mt-1 mb-5">Personal expense tracking</p>
          <ul className="space-y-2 text-xs flex-1">
            {['Unlimited transactions', 'Monthly budgets', 'Reports and charts', 'Excel & PDF exports'].map((f) => (
              <li key={f} className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                <Check className="w-3.5 h-3.5 muted" /> {f}
              </li>
            ))}
          </ul>
          <button disabled className="btn-secondary mt-6 w-full text-xs">
            {isPro ? 'Included' : 'Current plan'}
          </button>
        </div>

        <div className="card p-6 flex flex-col border-zinc-900 dark:border-zinc-300">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Pro</span>
            {isPro && <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Active</span>}
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2">
            ₹{status?.priceInr || 299} <span className="text-xs font-normal muted">/ month</span>
          </div>
          <p className="text-xs muted mt-1 mb-5">Automated reports and insights</p>
          <ul className="space-y-2 text-xs flex-1">
            {[
              'Everything in Free',
              'Spending insights & projections',
              'Monthly email summaries',
              'Budget limit alerts',
              'Recurring bill reminders',
            ].map((f) => (
              <li key={f} className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                <Check className="w-3.5 h-3.5" /> {f}
              </li>
            ))}
          </ul>
          <button
            disabled={isPro || paying}
            onClick={handleUpgrade}
            className="btn-primary mt-6 w-full text-xs"
          >
            {isPro ? 'Current plan' : paying ? 'Processing...' : 'Upgrade to Pro'}
          </button>
        </div>
      </div>

      {status?.payments?.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-[#282d37]">
            <h3 className="text-sm font-semibold">Billing history</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-[#13151a] muted border-b border-zinc-200 dark:border-[#282d37]">
                <tr>
                  <th className="py-2.5 px-5 font-medium">Reference</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Amount</th>
                  <th className="py-2.5 px-5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-[#22262e]">
                {status.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-5 font-mono muted">{p.razorpayOrderId}</td>
                    <td className="py-2.5 px-4 muted">{formatDate(p.createdAt)}</td>
                    <td className="py-2.5 px-4 font-medium tabular-nums">₹{p.amount}</td>
                    <td className="py-2.5 px-5 text-right capitalize">{p.status.toLowerCase()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
