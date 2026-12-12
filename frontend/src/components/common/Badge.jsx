export function Badge({ children, tone = 'default', className = '' }) {
  const tones = {
    default: 'bg-spark-card border-spark-border text-spark-muted',
    lime: 'bg-spark-lime text-spark-bg border-spark-lime font-bold',
    purple: 'bg-spark-purple/25 border-spark-purple/50 text-spark-text',
    success: 'bg-spark-success/15 border-spark-success/40 text-spark-success',
    error: 'bg-spark-error/15 border-spark-error/40 text-spark-error',
    warning: 'bg-spark-warning/15 border-spark-warning/40 text-spark-warning',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${
        tones[tone] || tones.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
