import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/common/Button';

export function NotFoundPage() {
  return (
    <section className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <p className="font-display text-7xl font-bold text-outline-lime">404</p>
      <h1 className="mt-4 font-display text-3xl font-bold text-spark-text">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-spark-muted">
        The stage you are looking for does not exist or has been moved.
      </p>
      <Link to="/" className="mt-6">
        <Button variant="primary">
          <ArrowLeft className="h-4 w-4" />
          Back to SPARK
        </Button>
      </Link>
    </section>
  );
}
