import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-16 muted gap-2">
      <Loader2 className="w-4 h-4 animate-spin" />
      <span className="text-xs">{label}</span>
    </div>
  );
}
