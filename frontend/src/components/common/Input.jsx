import { useId } from 'react';

export function Input({
  label,
  error,
  hint,
  id: providedId,
  type = 'text',
  className = '',
  rightElement,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-spark-text">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          type={type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full rounded-xl bg-spark-bg/80 border px-3.5 py-2.5 text-sm text-spark-text placeholder:text-spark-muted/60 focus:outline-none focus:ring-2 focus:ring-spark-lime/80 transition ${
            error ? 'border-spark-error' : 'border-spark-border focus:border-spark-lime'
          } ${rightElement ? 'pr-11' : ''} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightElement}</div>
        )}
      </div>
      {hint && !error && <p className="text-xs text-spark-muted">{hint}</p>}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-spark-error">
          {error}
        </p>
      )}
    </div>
  );
}
