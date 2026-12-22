import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  AlertTriangle,
  Clock,
  Receipt,
} from 'lucide-react';
import { bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatTime12h,
  getCountdown,
  toDateKey,
} from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import ReceiptModal from '../../components/bookings/ReceiptModal';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptBookingId, setReceiptBookingId] = useState(null);
  const [, setTick] = useState(0);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingApi.getMyBookings({ page: 1, limit: 50 });
      setBookings(res?.bookings || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your bookings overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const hasPaymentDue = bookings.some((b) => b.status === 'approved');
  useEffect(() => {
    if (!hasPaymentDue) return;
    const interval = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(interval);
  }, [hasPaymentDue]);

  const stats = useMemo(() => {
    const counts = { pending: 0, approved: 0, confirmed: 0, cancelled: 0 };
    for (const b of bookings) {
      if (counts[b.status] !== undefined) counts[b.status] += 1;
    }
    return counts;
  }, [bookings]);

  const paymentDueList = useMemo(
    () => bookings.filter((b) => b.status === 'approved'),
    [bookings]
  );

  const upcomingBookings = useMemo(() => {
    const todayKey = toDateKey(new Date());
    return bookings
      .filter((b) => b.status !== 'cancelled' && toDateKey(b.bookingDate) >= todayKey)
      .sort((a, b) => new Date(a.bookingDate) - new Date(b.bookingDate))
      .slice(0, 5);
  }, [bookings]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            Welcome back, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Track active requests, upcoming venue slots, and pending payment deadlines.
          </p>
        </div>
        <Link to="/student/auditoriums">
          <Button variant="primary">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Book an auditorium
          </Button>
        </Link>
      </div>

      {/* Urgent Payment Due Banner */}
      {paymentDueList.length > 0 && (
        <section
          aria-label="Action required: payment due"
          className="rounded-lg border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] p-5"
        >
          <div className="flex items-center gap-2 text-[var(--status-approved-ink)]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-sans-ui text-sm font-semibold">
              Payment required to lock {paymentDueList.length === 1 ? 'your reservation' : `${paymentDueList.length} reservations`}
            </h2>
          </div>
          <div className="mt-3 divide-y divide-[var(--status-approved-border)]/70">
            {paymentDueList.map((booking) => {
              const countdown = getCountdown(booking.paymentDeadline);
              return (
                <div
                  key={booking._id}
                  className="flex flex-col justify-between gap-3 py-3 first:pt-1 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--ink-primary)]">
                      {booking.auditorium?.name || 'Auditorium'} ·{' '}
                      <span className="font-mono-num text-sm">
                        {formatDate(booking.bookingDate)} ({formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)})
                      </span>
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-[var(--status-approved-ink)]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {countdown ? (
                        <span className="font-mono-num font-medium">
                          {countdown.expired ? 'Expired' : `Expires in ${countdown.label}`}
                        </span>
                      ) : (
                        'Complete payment before deadline'
                      )}
                      <span>· Amount due:</span>
                      <span className="font-mono-num font-semibold">{formatCurrency(booking.totalPrice)}</span>
                    </p>
                  </div>
                  <Link to={`/student/payment/${booking._id}`}>
                    <Button variant="primary" size="sm">
                      Pay {formatCurrency(booking.totalPrice)}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Status Summary Row */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: 'Pending Review', value: stats.pending, hint: 'Max 3 active' },
          { label: 'Payment Due', value: stats.approved, hint: '12h deadline' },
          { label: 'Confirmed', value: stats.confirmed, hint: 'Receipt ready' },
          { label: 'Cancelled', value: stats.cancelled, hint: 'Past / declined' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4"
          >
            <dt className="text-xs font-medium text-[var(--ink-secondary)]">{item.label}</dt>
            <dd className="font-mono-num mt-1.5 text-2xl font-semibold text-[var(--ink-primary)]">
              {loading ? '—' : item.value}
            </dd>
            <p className="mt-0.5 text-[11px] text-[var(--ink-tertiary)]">{item.hint}</p>
          </div>
        ))}
      </dl>

      {/* Upcoming Reservations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            Upcoming reservations
          </h2>
          <Link
            to="/student/my-bookings"
            className="inline-flex items-center gap-1 text-sm font-medium text-[var(--accent-primary)] hover:underline"
          >
            View all bookings
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <TableSkeleton rows={3} />
        ) : error ? (
          <ErrorState title="Could not load bookings" message={error} onRetry={loadBookings} />
        ) : upcomingBookings.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming reservations"
            description="Browse available campus auditoriums to submit your next event request."
            action={
              <Link to="/student/auditoriums">
                <Button variant="primary" size="sm">
                  Browse auditoriums
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
            {upcomingBookings.map((booking) => (
              <div
                key={booking._id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-sans-ui text-sm font-semibold text-[var(--ink-primary)]">
                      {booking.auditorium?.name || 'Auditorium'}
                    </h3>
                    <StatusBadge status={booking.status} compact />
                  </div>
                  <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                    {formatDate(booking.bookingDate)} · {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)}
                  </p>
                  <p className="truncate text-xs text-[var(--ink-tertiary)]">{booking.purpose}</p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono-num text-sm font-semibold text-[var(--ink-primary)]">
                    {formatCurrency(booking.totalPrice)}
                  </span>
                  {booking.status === 'approved' && (
                    <Link to={`/student/payment/${booking._id}`}>
                      <Button variant="primary" size="sm">
                        Pay now
                      </Button>
                    </Link>
                  )}
                  {booking.status === 'confirmed' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setReceiptBookingId(booking._id)}
                    >
                      <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                      Receipt
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ReceiptModal
        bookingId={receiptBookingId}
        open={Boolean(receiptBookingId)}
        onClose={() => setReceiptBookingId(null)}
      />
    </div>
  );
}
