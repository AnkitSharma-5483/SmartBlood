
import { PackageOpen } from "lucide-react";

export default function EmptyState({
  title = "No records found",
  message = "There is no data available at the moment.",
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
      <PackageOpen className="h-10 w-10 text-slate-400" />

      <h3 className="text-lg font-semibold text-slate-800">
        {title}
      </h3>

      <p className="max-w-md text-sm text-slate-500">
        {message}
      </p>

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
