import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Check, ArrowUpRight } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatRelativeTime } from '../../utils/formatters';
import Button from '../../components/ui/Button';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';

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
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            {unreadCount > 0
              ? `You have ${unreadCount} unread update${unreadCount > 1 ? 's' : ''}.`
              : 'All booking and payment updates are caught up.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" loading={markingAll} onClick={handleMarkAll}>
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Mark all as read
          </Button>
        )}
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState title="Could not load notifications" message={error} onRetry={load} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Updates about booking submissions, approvals, payments, and cancellations will appear here in real time."
        />
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
          {notifications.map((item) => {
            const targetLink = resolveLink(item);
            return (
              <li
                key={item._id}
                className={`flex flex-col justify-between gap-4 p-4 transition-colors sm:flex-row sm:items-start sm:p-5 ${
                  item.isRead ? '' : 'bg-[var(--accent-primary-subtle)]/45'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.isRead && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent-primary)]"
                        aria-label="Unread"
                      />
                    )}
                    <h2 className="font-sans-ui text-sm font-semibold text-[var(--ink-primary)]">
                      {item.title}
                    </h2>
                    <span className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {item.message}
                  </p>
                  {targetLink && (
                    <div className="pt-1">
                      <Link
                        to={targetLink}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        {item.type === 'PAYMENT_REQUEST' ? 'Complete payment' : 'View booking'}
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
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
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--ink-tertiary)] transition-colors hover:bg-[var(--status-cancelled-bg)] hover:text-[var(--status-cancelled-ink)]"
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
