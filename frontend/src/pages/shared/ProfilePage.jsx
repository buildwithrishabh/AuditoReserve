import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, LogOut, KeyRound, Shield, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5143D9] to-[#6C5CE7] text-xl font-bold text-white shadow-[var(--shadow-sm)]">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-[var(--ink-primary)]">{user?.name}</h2>
            <p className="truncate text-sm text-[var(--ink-secondary)]">{user?.email}</p>
          </div>
        </div>

        {/* Clean Info Tiles */}
        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
              <Shield className="h-5 w-5" aria-hidden="true" />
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
              <BadgeCheck className="h-5 w-5" aria-hidden="true" />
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
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <p>
            Profile editing and multi-device session listing are not exposed by the backend API. Contact campus administration if your account name or role needs an update.
          </p>
        </div>
      </section>

      {/* Password & Security Card */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">Password & security</h3>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Reset your password via a 10-minute email verification link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/forgot-password">
            <Button variant="secondary" size="md" className="rounded-xl">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Reset password
            </Button>
          </Link>
          <Button variant="dangerOutline" size="md" className="rounded-xl" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
}
