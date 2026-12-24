import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import LoadingSpinner from '../components/LoadingSpinner';
import KpiCard from '../components/KpiCard';

export default function InsightsPage() {
  const { user } = useAuth();
  const { format } = useCurrency();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    api
      .get('/insights')
      .then((res) => setData(res.data.data))
      .catch((err) => {
        if (err.response?.status === 403) setLocked(true);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading insights..." />;

  if (locked || (user?.plan !== 'PRO' && user?.role !== 'ADMIN')) {
    return (
      <div className="card p-8 text-center max-w-md mx-auto space-y-3">
        <h2 className="text-base font-semibold">Pro feature</h2>
        <p className="text-xs muted">
          Spending insights and savings projections are included on the Pro plan.
        </p>
        <div className="pt-1">
          <Link to="/billing" className="btn-primary text-xs">
            View plans
          </Link>
        </div>
      </div>
    );
  }

  const labelTone = {
    critical: 'text-red-600 dark:text-red-400',
    warning: 'text-amber-600 dark:text-amber-400',
    positive: 'text-emerald-700 dark:text-emerald-400',
    info: 'muted',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Insights</h1>
        <p className="text-xs muted mt-0.5">Summary notes based on your recent spending and budgets</p>
      </div>

      {data?.metrics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiCard label="Projected annual savings" value={format(data.metrics.projectedAnnualSavings)} />
          <KpiCard label="Monthly recurring" value={format(data.metrics.monthlyRecurring)} />
          <KpiCard label="Savings rate" value={`${data.metrics.savingsRate}%`} />
        </div>
      )}

      <div className="card divide-y divide-zinc-100 dark:divide-[#22262e]">
        {data?.insights?.map((item) => (
          <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <h3 className="text-sm font-medium">{item.title}</h3>
                <span className={`text-xs capitalize ${labelTone[item.severity] || 'muted'}`}>
                  {item.severity}
                </span>
              </div>
              <p className="text-xs muted leading-relaxed">{item.message}</p>
            </div>
            <div className="text-xs shrink-0 sm:text-right">
              <div className="muted">{item.category}</div>
              {item.potentialSavings > 0 && (
                <div className="font-medium text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                  Save ~{format(item.potentialSavings)}/mo
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
