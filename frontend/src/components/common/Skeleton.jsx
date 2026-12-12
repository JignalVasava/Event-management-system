export function EventCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-spark-border bg-spark-card overflow-hidden animate-pulse"
    >
      <div className="h-48 w-full bg-spark-deep-purple/50" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-20 rounded bg-spark-border" />
        <div className="h-6 w-3/4 rounded bg-spark-border" />
        <div className="h-4 w-1/2 rounded bg-spark-border" />
        <div className="pt-2 flex items-center justify-between">
          <div className="h-5 w-16 rounded bg-spark-border" />
          <div className="h-9 w-28 rounded-full bg-spark-border" />
        </div>
      </div>
    </div>
  );
}
