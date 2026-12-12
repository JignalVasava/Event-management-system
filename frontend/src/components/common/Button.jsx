export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime focus-visible:ring-offset-2 focus-visible:ring-offset-spark-bg disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-spark-lime text-spark-bg hover:brightness-95 active:scale-[0.99]',
    secondary:
      'bg-spark-card text-spark-text border border-spark-border hover:border-spark-purple/80 hover:bg-spark-card/80',
    outline:
      'bg-transparent text-spark-text border border-spark-border hover:border-spark-lime/70 hover:text-spark-lime',
    purple: 'bg-spark-purple text-spark-text hover:bg-spark-purple/90',
    danger: 'bg-spark-error/90 text-white hover:bg-spark-error',
    ghost: 'bg-transparent text-spark-muted hover:text-spark-text hover:bg-white/5',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
