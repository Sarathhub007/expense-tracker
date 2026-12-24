export default function KpiCard({ label, value, sub, delta, deltaPositive, valueClass = '' }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium muted">{label}</span>
        {delta !== undefined && (
          <span
            className={`text-xs font-medium tabular-nums ${
              deltaPositive === undefined
                ? 'text-zinc-500 dark:text-zinc-400'
                : deltaPositive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
            }`}
          >
            {delta}
          </span>
        )}
      </div>
      <div className={`text-2xl font-semibold tracking-tight tabular-nums mt-2 ${valueClass}`}>
        {value}
      </div>
      {sub && <p className="text-xs muted mt-1">{sub}</p>}
    </div>
  );
}
