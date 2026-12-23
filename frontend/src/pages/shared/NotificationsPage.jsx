import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Trash2,
  Check,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
} from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatRelativeTime } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';

const TYPE_META = {
  BOOKING_CONFIRMED: {
    icon: CheckCircle2,
    badgeBg: 'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]',
    accentBorder: '',
  },
  PAYMENT_SUCCESS: {
    icon: CheckCircle2,
    badgeBg: 'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]',
    accentBorder: '',
  },
  PAYMENT_REQUEST: {
    icon: AlertTriangle,
    badgeBg: 'bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]',
    accentBorder: 'border-l-4 border-l-amber-500',
  },
  BOOKING_APPROVED: {
    icon: AlertTriangle,
    badgeBg: 'bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]',
    accentBorder: 'border-l-4 border-l-amber-500',
  },
  BOOKING_PENDING: {
    icon: Clock,
    badgeBg: 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]',
    accentBorder: '',
  },
  BOOKING_CANCELLED: {
    icon: XCircle,
    badgeBg: 'bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-ink)]',
    accentBorder: '',
  },
};

const FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'action', label: 'Action required' },
  { id: 'confirmed', label: 'Confirmed' },
];

export default function NotificationsPage() {
  const { isAdmin } = useAuth();
  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();
  const toast = useToast();
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    setError('');
    try {
      await fetchNotifications({ page: 1, limit: 50 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load notifications.'));
    }
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.isRead);
    if (filter === 'action') {
      return notifications.filter((n) => n.type === 'PAYMENT_REQUEST' || n.type === 'BOOKING_APPROVED');
    }
    if (filter === 'confirmed') {
      return notifications.filter((n) => n.type === 'BOOKING_CONFIRMED' || n.type === 'PAYMENT_SUCCESS');
    }
    return notifications;
  }, [notifications, filter]);

  const handleMarkRead = async (id) => {
    setBusyId(id);
    try {
      await markAsRead(id);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await deleteNotification(id);
      toast.success('Notification removed.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const resolveLink = (item) => {
    const bookingId = item?.data?.bookingId;
    if (!bookingId) return null;
    if (isAdmin) return '/admin/bookings';
    if (item.type === 'PAYMENT_REQUEST') return `/student/payment/${bookingId}`;
    if (item.type === 'BOOKING_CONFIRMED' || item.type === 'PAYMENT_SUCCESS') {
      return `/student/my-bookings?receipt=${bookingId}`;
    }
    return '/student/my-bookings';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={
          unreadCount > 0
            ? `You have ${unreadCount} unread update${unreadCount > 1 ? 's' : ''}.`
            : 'All booking and payment updates are caught up.'
        }
        action={
          unreadCount > 0 && (
            <Button variant="secondary" size="sm" className="rounded-xl" loading={markingAll} onClick={handleMarkAll}>
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all as read
            </Button>
          )
        }
      />

      {/* Filter Chips */}
      {notifications.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter notifications">
          {FILTER_CHIPS.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(chip.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState title="Could not load notifications" message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'all' ? 'No notifications yet' : 'No matching notifications'}
          description={
            filter === 'all'
              ? 'Updates about booking submissions, approvals, payments, and cancellations will appear here in real time.'
              : 'Try switching back to "All" to view your full notification history.'
          }
        />
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
          {filtered.map((item) => {
            const meta = TYPE_META[item.type] || {
              icon: Bell,
              badgeBg: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]',
              accentBorder: '',
            };
            const Icon = meta.icon;
            const targetLink = resolveLink(item);
            const isActionReq = item.type === 'PAYMENT_REQUEST';

            return (
              <li
                key={item._id}
                className={`flex flex-col justify-between gap-4 p-4 transition-colors sm:flex-row sm:items-start sm:p-5 ${meta.accentBorder} ${
                  item.isRead ? '' : 'bg-[var(--accent-primary-subtle)]/30'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.badgeBg}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]"
                          aria-label="Unread"
                        />
                      )}
                      <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                        {item.title}
                      </h2>
                      <span className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.message}
                    </p>
                    {targetLink && (
                      <div className="pt-1.5">
                        {isActionReq ? (
                          <Link to={targetLink}>
                            <Button variant="primary" size="sm" className="rounded-lg">
                              Complete payment
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </Link>
                        ) : (
                          <Link
                            to={targetLink}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                          >
                            View booking
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
                  {!item.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === item._id}
                      onClick={() => handleMarkRead(item._id)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark read
                    </Button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === item._id}
                    onClick={() => handleDelete(item._id)}
                    aria-label="Delete notification"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--status-cancelled-bg)] hover:text-[var(--status-cancelled-ink)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
