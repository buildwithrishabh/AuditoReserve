import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, MailCheck } from 'lucide-react';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authApi } from '../../api/endpoints';
import { UNIVERSITY_DOMAIN } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter the email address associated with your account.');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgetPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not send password reset email.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Forgot password"
      subtitle="We will send a 10-minute reset link to your registered email address."
      footer={
        <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
            <MailCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            Password reset instructions have been sent to{' '}
            <strong className="font-medium text-[var(--ink-primary)]">{email}</strong>. The link expires in 10 minutes.
          </p>
          <Link to="/login">
            <Button variant="primary" size="lg" className="w-full rounded-xl">
              Return to sign in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          <Input
            label="Registered email"
            type="email"
            required
            placeholder={UNIVERSITY_DOMAIN ? `you@${UNIVERSITY_DOMAIN}` : 'you@university.edu'}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError('');
            }}
          />
          <Button type="submit" variant="primary" size="lg" className="w-full rounded-xl shadow-[var(--shadow-sm)]" loading={submitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
