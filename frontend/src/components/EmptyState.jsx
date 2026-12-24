export default function EmptyState({ title = 'No records yet', description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-4">
      <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{title}</h3>
      {description && <p className="text-xs muted mt-1 max-w-xs">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
