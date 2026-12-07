import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface LoadingButtonContentProps {
  loading?: boolean;
  children: ReactNode;
  spinnerSize?: number;
  gapClassName?: string;
}

/**
 * Preserves the button's exact dimensions via an invisible label layer while
 * rendering a centered spinning indicator during async operations.
 */
export function LoadingButtonContent({
  loading = false,
  children,
  spinnerSize = 16,
  gapClassName = "gap-2",
}: LoadingButtonContentProps) {
  return (
    <span className="inline-grid place-items-center">
      <span
        className={`col-start-1 row-start-1 inline-flex items-center justify-center ${gapClassName} ${
          loading ? "invisible" : ""
        }`}
      >
        {children}
      </span>
      {loading && (
        <span
          className="col-start-1 row-start-1 inline-flex items-center justify-center"
          aria-hidden="true"
        >
          <Loader2 size={spinnerSize} className="animate-spin" />
        </span>
      )}
    </span>
  );
}
