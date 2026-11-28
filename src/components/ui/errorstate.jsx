
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorState({
  title = "Something went wrong",
  message = "Unable to load data. Please try again.",
  onRetry,
}) {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-xl border border-red-100 bg-red-50 p-6 text-center">
      <AlertCircle className="h-10 w-10 text-red-500" />

      <h3 className="text-lg font-semibold text-slate-800">
        {title}
      </h3>

      <p className="max-w-md text-sm text-slate-500">
        {message}
      </p>

      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      )}
    </div>
  );
}
