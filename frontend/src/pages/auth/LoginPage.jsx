import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, MailCheck, Eye, EyeOff } from 'lucide-react';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../utils/formatters';

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendDone, setResendDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname;

  const validate = () => {
    const errs = {};
    if (!email.trim()) errs.email = 'Enter your university email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (!password) errs.password = 'Enter your password.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setNeedsVerification(false);
    setResendDone(false);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      const role = res?.user?.role;
      toast.success(`Welcome back, ${res?.user?.name || 'user'}.`, 'Signed in');
      if (from && !from.startsWith('/login') && !from.startsWith('/register')) {
        navigate(from, { replace: true });
      } else {
        navigate(role === 'admin' ? '/admin/dashboard' : '/student/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = extractErrorMessage(err, 'Invalid credentials.');
      setServerError(msg);
      if (err.response?.status === 401 && /verify/i.test(msg)) {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email.trim()) return;
    setResending(true);
    try {
      await authApi.resendVerification(email.trim());
      setResendDone(true);
      toast.success('Verification email sent. Please check your inbox.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not resend verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Access your campus auditorium bookings, payment links, and receipts."
      footer={
        <>
          New to AuditoReserve?{' '}
          <Link to="/register" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{serverError}</span>
            </div>
            {needsVerification && !resendDone && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={resending}
                onClick={handleResendVerification}
                className="mt-2"
              >
                Resend verification email
              </Button>
            )}
            {resendDone && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--status-confirmed-ink)]">
                <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verification email dispatched to {email}.
              </p>
            )}
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder="you@tmu.ac.in"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setFieldErrors((p) => ({ ...p, email: undefined }));
          }}
          error={fieldErrors.email}
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-sm font-medium text-[var(--ink-primary)]">
              Password <span className="text-[var(--status-cancelled-ink)]" aria-hidden="true">*</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              aria-invalid={Boolean(fieldErrors.password)}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              className={`h-10 w-full rounded-lg border bg-[var(--surface-elevated)] pl-3 pr-10 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] transition-colors focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 ${
                fieldErrors.password ? 'border-[var(--status-cancelled-ink)]' : 'border-[var(--border-strong)]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {fieldErrors.password && (
            <p role="alert" className="text-xs font-medium text-[var(--status-cancelled-ink)]">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="mt-2 w-full rounded-xl shadow-[var(--shadow-sm)] transition-transform active:scale-[0.99]"
          loading={submitting}
        >
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
