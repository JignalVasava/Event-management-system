import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getApiErrorMessage } from '../../utils/format';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

export function AuthPromptModal({ isOpen, onClose, event, onAuthenticated }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError('');
      setSubmitting(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password to sign in.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      if (onAuthenticated) {
        await onAuthenticated(user);
      }
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => !submitting && onClose()} title="Sign in to book tickets">
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-spark-border bg-spark-bg/70 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-spark-purple/25 text-spark-lime">
            <Lock className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <p className="font-semibold text-spark-text">
              {event ? `Reserve seats for ${event.name}` : 'Sign in to your SPARK account'}
            </p>
            <p className="mt-0.5 text-xs text-spark-muted">
              Log in or create an account to lock in tickets and manage your bookings.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@campus.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="text-spark-muted hover:text-spark-text focus:outline-none focus-visible:ring-2 focus-visible:ring-spark-lime rounded"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-end gap-3 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </form>

        <div className="border-t border-spark-border pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-spark-muted">
          <span>Don&apos;t have an account yet?</span>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              state={{ from: event ? { pathname: `/events/${event.id}` } : { pathname: '/' } }}
              onClick={onClose}
              className="font-medium text-spark-text hover:text-spark-lime"
            >
              Open Login Page
            </Link>
            <Link
              to="/register"
              state={{ from: event ? { pathname: `/events/${event.id}` } : { pathname: '/' } }}
              onClick={onClose}
              className="font-semibold text-spark-lime hover:underline"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
