import { Link } from 'react-router-dom';

export function SparkLogo({ to = '/' }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime rounded-full px-1 py-0.5"
      aria-label="SPARK Home"
    >
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-spark-lime text-spark-bg shadow-sm">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-spark-text">
        SPARK<span className="text-spark-lime">.</span>
      </span>
    </Link>
  );
}
