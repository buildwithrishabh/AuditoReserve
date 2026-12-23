import { BOOKING_STATUS } from '../../utils/constants';

const TONE_STYLES = {
  pending:
    'bg-[var(--status-pending-bg)] text-[var(--status-pending-ink)] border-[var(--status-pending-border)]',
  approved:
    'bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)] border-[var(--status-approved-border)]',
  confirmed:
    'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)] border-[var(--status-confirmed-border)]',
  cancelled:
    'bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-ink)] border-[var(--status-cancelled-border)]',
};

export default function StatusBadge({ status, compact = false, className = '' }) {
  const meta = BOOKING_STATUS[status] || {
    label: status || 'Unknown',
    shortLabel: status || 'Unknown',
    tone: 'pending',
  };

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_STYLES[meta.tone] || TONE_STYLES.pending} ${className}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      <span className="truncate">{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
