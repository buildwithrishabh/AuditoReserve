import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, MailCheck } from 'lucide-react';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import PasswordInput from '../../components/ui/PasswordInput';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/endpoints';
import { UNIVERSITY_DOMAIN } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState('');
  const [resending, setResending] = useState(false);

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Enter your full name.';
    if (!email.trim()) errs.email = 'Enter your university email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (!password) errs.password = 'Create a password.';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setRegisteredEmail(email.trim());
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Registration failed. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail) return;
    setResending(true);
    try {
      await authApi.resendVerification(registeredEmail);
      toast.success('Verification email sent again.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to resend verification email.'));
    } finally {
      setResending(false);
    }
  };

  if (registeredEmail) {
    return (
      <AuthShell
        title="Verify your email"
        subtitle="Your account has been created and needs email confirmation."
        footer={
          <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Return to sign in
          </Link>
        }
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
            <MailCheck className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            We sent a verification link to{' '}
            <strong className="font-semibold text-[var(--ink-primary)] break-all">{registeredEmail}</strong>.
            Open the link within 24 hours to activate your account.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <Link to="/login">
              <Button variant="primary" size="lg" className="w-full rounded-xl">
                Go to sign in
              </Button>
            </Link>
            <Button variant="secondary" size="md" className="rounded-xl" loading={resending} onClick={handleResend}>
              Resend verification email
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Register with your institutional email to request campus auditoriums."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        )}

        <Input
          label="Full name"
          type="text"
          name="name"
          autoComplete="name"
          required
          placeholder="e.g., Priya Sharma"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setFieldErrors((p) => ({ ...p, name: undefined }));
          }}
          error={fieldErrors.name}
        />

        <Input
          label="University email"
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder={UNIVERSITY_DOMAIN ? `you@${UNIVERSITY_DOMAIN}` : 'you@tmu.ac.in'}
          helper={
            UNIVERSITY_DOMAIN
              ? `Use your official @${UNIVERSITY_DOMAIN} email address.`
              : 'Use your official @tmu.ac.in email address.'
          }
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setFieldErrors((p) => ({ ...p, email: undefined }));
          }}
          error={fieldErrors.email}
        />

        <PasswordInput
          id="register-password"
          label="Password"
          name="password"
          autoComplete="new-password"
          required
          placeholder="At least 6 characters"
          value={password}
          error={fieldErrors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            setFieldErrors((p) => ({ ...p, password: undefined }));
          }}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="mt-2 w-full rounded-xl shadow-[var(--shadow-sm)] transition-transform active:scale-[0.99]"
          loading={submitting}
        >
          Create student account
        </Button>
      </form>
    </AuthShell>
  );
}
