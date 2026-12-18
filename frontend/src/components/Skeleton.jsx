import { cx } from "../utils/cx";

// A grey pulsing block that stands in for content while it loads
export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-lg bg-slate-200", className)} />;
}

// A card-shaped placeholder
export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-4">
        <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="mt-4 h-3 w-full" />
      <Skeleton className="mt-2 h-3 w-4/5" />
    </div>
  );
}

// Several card placeholders in a column. The message is for screen readers.
export function SkeletonList({ count = 4 }) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Loading...</span>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}