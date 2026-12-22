import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, LogOut, KeyRound, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';
import Button from '../../components/ui/Button';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Account & session
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Your institutional identity and active sign-in controls.
        </p>
      </div>

      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6">
        <div className="flex flex-wrap items-center gap-4 border-b border-[var(--border-subtle)] pb-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-lg font-semibold text-[var(--accent-primary)]">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
              {user?.name}
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">{user?.email}</p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-[var(--ink-tertiary)]">
              Role
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium capitalize text-[var(--ink-primary)]">
              <Shield className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              {user?.role}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[var(--ink-tertiary)]">
              Email verification
            </dt>
            <dd className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--status-confirmed-ink)]">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              {user?.isVerified ? 'Verified university email' : 'Unverified'}
            </dd>
          </div>
        </dl>

        <p className="mt-6 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5 text-xs leading-relaxed text-[var(--ink-tertiary)]">
          Profile editing and multi-device session listing are not exposed by the backend API. Contact campus administration if your account name or role needs an update.
        </p>
      </section>

      <section className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-sans-ui text-sm font-semibold text-[var(--ink-primary)]">
            Password & security
          </h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Reset your password via a 10-minute email verification link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/forgot-password">
            <Button variant="secondary" size="sm">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Reset password
            </Button>
          </Link>
          <Button variant="dangerOutline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
}
