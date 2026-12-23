import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  AlertTriangle,
  Clock,
  Receipt,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatTime12h,
  getCountdown,
  shortBookingRef,
  toDateKey,
} from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import PageHeader from '../../components/ui/PageHeader';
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
      .slice(0, 6);
  }, [bookings]);

  const confirmedCount = stats.confirmed;

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Hello, ${user?.name?.split(' ')[0] || 'Student'}`}
        description="Your reservation schedule, pending approvals, and payment deadlines."
        action={
          <Link to="/student/auditoriums">
            <Button variant="primary">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Book an auditorium
            </Button>
          </Link>
        }
      />

      {/* Payment Due Priority Banner */}
      {paymentDueList.length > 0 && (
        <section
          aria-label="Action required: payment due"
          className="rounded-xl border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] p-4 sm:p-5"
        >
          <div className="flex items-center gap-2 text-[var(--status-approved-ink)]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-semibold">
              Action required — complete payment to confirm{' '}
              {paymentDueList.length === 1 ? 'your reservation' : `${paymentDueList.length} reservations`}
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
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      {booking.auditorium?.name || 'Auditorium'}
                    </p>
                    <p className="font-mono-num mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--status-approved-ink)]">
                      <span>{formatDate(booking.bookingDate)}</span>
                      <span>
                        {formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {countdown ? (countdown.expired ? 'Expired' : countdown.label) : 'Due soon'}
                      </span>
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

      {/* Two-Column Personal Workspace */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Upcoming Reservations */}
        <section className="space-y-3 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Upcoming reservations
            </h2>
            <Link
              to="/student/my-bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              View all history
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : error ? (
            <ErrorState title="Could not load bookings" message={error} onRetry={loadBookings} />
          ) : upcomingBookings.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming reservations"
              description="Open any campus auditorium to check its calendar and submit a request."
              action={
                <Link to="/student/auditoriums">
                  <Button variant="primary" size="sm">
                    Browse auditoriums
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
              {upcomingBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                        {booking.auditorium?.name || 'Auditorium'}
                      </h3>
                      <StatusBadge status={booking.status} compact />
                    </div>
                    <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                      {formatDate(booking.bookingDate)} · {formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)} · {shortBookingRef(booking._id)}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-tertiary)]">{booking.purpose}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono-num text-sm font-semibold text-[var(--ink-primary)]">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                    {booking.status === 'approved' && (
                      <Link to={`/student/payment/${booking._id}`}>
                        <Button variant="primary" size="sm">Pay</Button>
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

        {/* Right: Booking Summary Rail */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
            <h2 className="text-sm font-semibold text-[var(--ink-primary)]">Request status summary</h2>
            <dl className="mt-4 divide-y divide-[var(--border-subtle)] text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <Clock className="h-4 w-4 text-[var(--status-pending-ink)]" aria-hidden="true" />
                  Pending review
                </dt>
                <dd className="font-mono-num font-bold text-[var(--ink-primary)]">
                  {loading ? '—' : stats.pending}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <AlertTriangle className="h-4 w-4 text-[var(--status-approved-ink)]" aria-hidden="true" />
                  Payment due
                </dt>
                <dd className="font-mono-num font-bold text-[var(--status-approved-ink)]">
                  {loading ? '—' : stats.approved}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--status-confirmed-ink)]" aria-hidden="true" />
                  Confirmed
                </dt>
                <dd className="font-mono-num font-bold text-[var(--ink-primary)]">
                  {loading ? '—' : confirmedCount}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5 pb-0">
                <dt className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                  <XCircle className="h-4 w-4 text-[var(--status-cancelled-ink)]" aria-hidden="true" />
                  Cancelled
                </dt>
                <dd className="font-mono-num font-bold text-[var(--ink-primary)]">
                  {loading ? '—' : stats.cancelled}
                </dd>
              </div>
            </dl>
            <p className="mt-4 rounded-lg bg-[var(--surface-canvas)] p-3 text-xs leading-relaxed text-[var(--ink-tertiary)]">
              Pending slots used: <strong className="font-mono-num text-[var(--ink-primary)]">{stats.pending} / 3</strong>. Wait for review or cancel a request to free up capacity.
            </p>
          </div>
        </aside>
      </div>

      <ReceiptModal
        bookingId={receiptBookingId}
        open={Boolean(receiptBookingId)}
        onClose={() => setReceiptBookingId(null)}
      />
    </div>
  );
}
