import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  LogOut,
  KeyRound,
  Shield,
  Info,
  MailCheck,
  AlertCircle,
  Send,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../api/endpoints';
import { extractErrorMessage, getInitials } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetError, setResetError] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const openResetModal = () => {
    setResetSent(false);
    setResetError('');
    setResetModalOpen(true);
  };

  const closeResetModal = () => {
    if (sendingReset) return;
    setResetModalOpen(false);
  };

  const handleSendResetLink = async () => {
    if (!user?.email) {
      setResetError('No registered email address is available for this account.');
      return;
    }

    setSendingReset(true);
    setResetError('');
    try {
      await authApi.forgetPassword(user.email);
      setResetSent(true);
      toast.success(`Password reset link sent to ${user.email}.`, 'Email sent');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not send password reset email.');
      setResetError(msg);
      toast.error(msg, 'Reset failed');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Account & session"
        description="Your institutional identity and active sign-in controls."
      />

      {/* Profile Summary Card */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)]">
        <div className="flex flex-wrap items-center gap-4 border-b border-[var(--border-subtle)] pb-6">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-xl font-bold text-white shadow-[var(--shadow-sm)]">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-bold text-[var(--ink-primary)]">{user?.name}</h2>
            <p className="truncate text-sm text-[var(--ink-secondary)]">{user?.email}</p>
          </div>
        </div>

        {/* Clean Info Tiles */}
        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
              <Shield className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <dt className="text-xs font-medium text-[var(--ink-tertiary)]">Role</dt>
              <dd className="text-sm font-bold capitalize text-[var(--ink-primary)]">
                {user?.role}
              </dd>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
              <BadgeCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <dt className="text-xs font-medium text-[var(--ink-tertiary)]">
                Email verification
              </dt>
              <dd className="text-sm font-bold text-[var(--status-confirmed-ink)]">
                {user?.isVerified ? 'Verified university email' : 'Unverified'}
              </dd>
            </div>
          </div>
        </dl>

        {/* Styled Info Callout */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)]/55 p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
          <p>
            Need to update your name, university email, or role? Contact campus administration for assistance.
          </p>
        </div>
      </section>

      {/* Password & Security Card */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center">
        <div className="min-w-0 max-w-md">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Password & security</h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Reset your password via a 10-minute email verification link without leaving this page.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap">
          <Button variant="secondary" size="md" className="rounded-xl whitespace-nowrap" onClick={openResetModal}>
            <KeyRound className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Reset password
          </Button>
          <Button variant="dangerOutline" size="md" className="rounded-xl whitespace-nowrap" onClick={handleLogout}>
            <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </section>

      {/* In-Page Reset Password Modal (No Redirect) */}
      <Modal
        open={resetModalOpen}
        onClose={closeResetModal}
        title={resetSent ? 'Reset link sent' : 'Reset password'}
        description={
          resetSent
            ? 'Check your institutional inbox to finish updating your password.'
            : 'Send a secure 10-minute password reset link to your registered email.'
        }
        maxWidth="max-w-md"
        footer={
          resetSent ? (
            <Button variant="primary" className="rounded-xl" onClick={closeResetModal}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="secondary" className="rounded-xl" disabled={sendingReset} onClick={closeResetModal}>
                Cancel
              </Button>
              <Button variant="primary" className="rounded-xl" loading={sendingReset} onClick={handleSendResetLink}>
                <Send className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Send reset link
              </Button>
            </>
          )
        }
      >
        {resetSent ? (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
              <MailCheck className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              A password reset link has been sent to{' '}
              <strong className="font-semibold text-[var(--ink-primary)] break-all">{user?.email}</strong>.
              Open the link within <strong>10 minutes</strong> to choose a new password.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {resetError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{resetError}</span>
              </div>
            )}

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5">
              <p className="text-xs font-medium text-[var(--ink-tertiary)]">Registered email address</p>
              <p className="mt-0.5 break-all text-sm font-semibold text-[var(--ink-primary)]">{user?.email}</p>
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              For security, password updates are verified via a one-time email link that expires in 10 minutes. Clicking <strong>Send reset link</strong> keeps you signed in right here.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
