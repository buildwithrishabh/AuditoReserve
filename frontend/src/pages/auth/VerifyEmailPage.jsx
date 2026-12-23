import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authApi } from '../../api/endpoints';
import { UNIVERSITY_DOMAIN } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState(token ? 'verifying' : 'missing');
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState('');

  useEffect(() => {
    if (!token) return;
    let active = true;

    async function run() {
      setStatus('verifying');
      try {
        const res = await authApi.verifyEmail(token);
        if (!active) return;
        setStatus('success');
        setMessage(res?.message || 'Your email has been verified. You can now sign in.');
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setMessage(extractErrorMessage(err, 'This verification link is invalid or has expired.'));
      }
    }

    run();
    return () => {
      active = false;
    };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    setResendNotice('');
    try {
      await authApi.resendVerification(resendEmail.trim());
      setResendNotice('A new verification link has been sent to your email.');
    } catch (err) {
      setResendNotice(extractErrorMessage(err, 'Could not resend verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirming your institutional email address."
      footer={
        <Link to="/login" className="font-semibold text-[var(--accent-primary)] hover:underline">
          Go to sign in
        </Link>
      }
    >
      {status === 'verifying' && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
          <p className="text-sm text-[var(--ink-secondary)]">Verifying your token...</p>
        </div>
      )}

      {status === 'success' && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">{message}</p>
          <Link to="/login">
            <Button variant="primary" size="lg" className="w-full rounded-xl">
              Continue to sign in
            </Button>
          </Link>
        </div>
      )}

      {(status === 'error' || status === 'missing') && (
        <div className="space-y-5">
          <div className="flex items-start gap-2.5 rounded-md border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {status === 'missing'
                ? 'Verification token is missing from the link.'
                : message}
            </span>
          </div>

          <form onSubmit={handleResend} className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Need a fresh verification link?
            </p>
            <Input
              type="email"
              placeholder={UNIVERSITY_DOMAIN ? `you@${UNIVERSITY_DOMAIN}` : 'you@university.edu'}
              required
              value={resendEmail}
              onChange={(e) => setResendEmail(e.target.value)}
            />
            <Button type="submit" variant="secondary" className="w-full rounded-xl" loading={resending}>
              Resend verification email
            </Button>
            {resendNotice && (
              <p className="text-xs text-[var(--ink-secondary)]">{resendNotice}</p>
            )}
          </form>
        </div>
      )}
    </AuthShell>
  );
}
