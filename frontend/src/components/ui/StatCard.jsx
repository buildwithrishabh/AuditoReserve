const TONE_MAP = {
  neutral: {
    bg: 'bg-[var(--surface-subtle)]',
    icon: 'text-[var(--ink-secondary)]',
    value: 'text-[var(--ink-primary)]',
  },
  violet: {
    bg: 'bg-[var(--accent-primary-subtle)]',
    icon: 'text-[var(--accent-primary-text)]',
    value: 'text-[var(--ink-primary)]',
  },
  teal: {
    bg: 'bg-[var(--accent-secondary-subtle)]',
    icon: 'text-[var(--accent-secondary)]',
    value: 'text-[var(--ink-primary)]',
  },
  success: {
    bg: 'bg-[var(--status-confirmed-bg)]',
    icon: 'text-[var(--status-confirmed-ink)]',
    value: 'text-[var(--ink-primary)]',
  },
  warning: {
    bg: 'bg-[var(--status-approved-bg)]',
    icon: 'text-[var(--status-approved-ink)]',
    value: 'text-[var(--status-approved-ink)]',
  },
  danger: {
    bg: 'bg-[var(--status-cancelled-bg)]',
    icon: 'text-[var(--status-cancelled-ink)]',
    value: 'text-[var(--ink-primary)]',
  },
};

export default function StatCard({ label, value, hint, icon: Icon, tone = 'neutral', loading = false }) {
  const styles = TONE_MAP[tone] || TONE_MAP.neutral;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)]">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-xs font-medium text-[var(--ink-secondary)]">{label}</dt>
        {Icon && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${styles.bg} ${styles.icon}`}
            aria-hidden="true"
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <dd className={`font-mono-num mt-3 text-2xl font-bold tracking-tight ${styles.value}`}>
        {loading ? (
          <span className="skeleton-pulse inline-block h-7 w-14 rounded-md" aria-hidden="true" />
        ) : (
          value
        )}
      </dd>
      {hint && <p className="mt-1 text-xs text-[var(--ink-tertiary)]">{hint}</p>}
    </div>
  );
}
