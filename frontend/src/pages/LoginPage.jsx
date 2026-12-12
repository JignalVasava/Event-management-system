import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../utils/format';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fromState = location.state?.from;
  const redirectPath = fromState
    ? `${fromState.pathname || '/'}${fromState.search || ''}${fromState.hash || ''}`
    : '/';

  const validateForm = () => {
    const errors = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    if (!password) {
      errors.password = 'Password is required';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      if (redirectPath === '/' && loggedInUser.role === 'ADMIN') {
        navigate('/admin/events', { replace: true });
      } else {
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="relative py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center min-h-[calc(100vh-9rem)]">
      <div className="spark-ambient-glow pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-md rounded-2xl border border-spark-border bg-spark-card/90 p-8 shadow-2xl shadow-spark-deep-purple/40 backdrop-blur">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-spark-lime">
            Welcome back
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-spark-text">
            Sign in to SPARK
          </h1>
          <p className="mt-1 text-sm text-spark-muted">
            Access live campus events, book passes, and manage your tickets.
          </p>
        </div>

        {location.state?.registered && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-spark-success/40 bg-spark-success/10 px-4 py-3 text-sm text-spark-success"
          >
            Account created successfully. Sign in to continue.
          </div>
        )}

        {serverError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-spark-error/40 bg-spark-error/10 px-4 py-3 text-sm text-spark-error"
          >
            {serverError}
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
            error={fieldErrors.email}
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
            error={fieldErrors.password}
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

          <Button type="submit" disabled={submitting} className="w-full mt-2" size="lg">
            {submitting ? 'Signing in...' : 'Sign In'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-spark-muted">
          New to SPARK?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-spark-lime hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </section>
  );
}
