import { AlertCircle, RefreshCw, Inbox, Loader2 } from 'lucide-react';
import Button from './Button';

export function LoadingScreen({ label = 'Loading...' }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-4 py-16 text-[var(--ink-secondary)]"
    >
      <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-primary)]" aria-hidden="true" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-14 text-center ${className}`}
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[var(--ink-primary)]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load content',
  message = 'Something went wrong while fetching data. Please try again.',
  onRetry,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)]/50 px-6 py-10 text-center ${className}`}
    >
      <AlertCircle
        className="mb-3 h-5 w-5 text-[var(--status-cancelled-ink)]"
        aria-hidden="true"
      />
      <h3 className="text-base font-semibold text-[var(--ink-primary)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}

export function VenueCardSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <div className="skeleton-pulse aspect-[4/3] w-full rounded-xl" />
      <div className="space-y-2.5 pt-3.5">
        <div className="flex items-center justify-between gap-4">
          <div className="skeleton-pulse h-5 w-2/3 rounded-md" />
          <div className="skeleton-pulse h-4 w-16 rounded-md" />
        </div>
        <div className="skeleton-pulse h-4 w-full rounded-md" />
        <div className="skeleton-pulse h-4 w-4/5 rounded-md" />
        <div className="flex gap-1.5 pt-1">
          <div className="skeleton-pulse h-6 w-20 rounded-md" />
          <div className="skeleton-pulse h-6 w-16 rounded-md" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
    >
      <span className="sr-only">Loading table rows...</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex-1 space-y-2">
            <div className="skeleton-pulse h-4 w-48 rounded-md" />
            <div className="skeleton-pulse h-3 w-32 rounded-md" />
          </div>
          <div className="skeleton-pulse h-6 w-24 rounded-md" />
          <div className="skeleton-pulse h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
