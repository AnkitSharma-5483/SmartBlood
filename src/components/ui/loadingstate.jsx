
import { LoaderCircle } from "lucide-react";

export default function LoadingState({
  message = "Loading data...",
}) {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center gap-3">
      <LoaderCircle className="h-9 w-9 animate-spin text-red-600" />

      <p className="text-sm font-medium text-slate-500">
        {message}
      </p>
    </div>
  );
}
