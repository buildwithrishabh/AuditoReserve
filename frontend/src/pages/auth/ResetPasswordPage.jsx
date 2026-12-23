import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../utils/formatters';

export default function ResetPasswordPage() {
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const token = paramToken || searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Reset token is missing from the link.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired reset link.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password for your AuditoReserve account."
      footer={
        <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
          Back to sign in
        </Link>
      }
    >
      {done ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Your password has been updated. All previous sessions have been cleared.
          </p>
          <Link to="/login">
            <Button variant="primary" className="w-full">
              Sign in with new password
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="reset-password" className="block text-sm font-medium text-[var(--ink-primary)]">
              New password <span className="text-[var(--status-cancelled-ink)]" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] pl-3 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-all duration-150 focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="reset-confirm-password" className="block text-sm font-medium text-[var(--ink-primary)]">
              Confirm new password <span className="text-[var(--status-cancelled-ink)]" aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <input
                id="reset-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-elevated)] pl-3 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-all duration-150 focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </div>
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full rounded-xl" loading={submitting}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
