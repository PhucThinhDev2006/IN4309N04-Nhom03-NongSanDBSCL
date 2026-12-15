import { AlertCircle, Inbox } from 'lucide-react';

interface Props {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyText?: string;
}

export function StatusView({ loading, error, empty, emptyText = 'Chưa có dữ liệu phù hợp.' }: Props) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-44 animate-pulse rounded-2xl border border-hairline bg-surface p-5"
          >
            <div className="h-4 w-1/3 rounded bg-mist" />
            <div className="mt-4 h-6 w-3/4 rounded bg-mist" />
            <div className="mt-3 h-4 w-1/2 rounded bg-mist" />
            <div className="mt-6 h-8 w-2/5 rounded-lg bg-mist" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-recall-soft p-4 text-sm text-recall">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold">Không thể tải dữ liệu</p>
          <p className="mt-0.5 text-recall/90">{error}</p>
        </div>
      </div>
    );
  }

  if (empty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-hairline bg-surface px-6 py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-mist text-slate-muted">
          <Inbox className="h-6 w-6" />
        </div>
        <p className="mt-3 text-sm font-medium text-slate-muted">{emptyText}</p>
      </div>
    );
  }

  return null;
}
