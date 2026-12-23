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
  Bell,
} from 'lucide-react';
import { bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatTime12h,
  shortBookingRef,
  toDateKey,
} from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import CountdownTimer from '../../components/ui/CountdownTimer';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import { ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import ReceiptModal from '../../components/bookings/ReceiptModal';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [totalBookings, setTotalBookings] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptBookingId, setReceiptBookingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingApi.getMyBookings({ page: 1, limit: 50 });
      const list = res?.bookings || [];
      setBookings(list);
      setTotalBookings(res?.pagination?.totalItems ?? list.length);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your bookings overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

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

  const lastConfirmed = useMemo(
    () => bookings.find((b) => b.status === 'confirmed') || null,
    [bookings]
  );

  const pendingPct = Math.min(100, (stats.pending / 3) * 100);

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Hello, ${user?.name?.split(' ')[0] || 'Student'}`}
        description="Your reservation schedule, pending approvals, and payment deadlines."
        action={
          <Link to="/student/auditoriums">
            <Button variant="primary" className="rounded-xl shadow-[var(--shadow-xs)]">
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
          className="rounded-2xl border border-[var(--status-approved-border)] border-l-4 border-l-amber-500 bg-[var(--status-approved-bg)] p-4 sm:p-5"
        >
          <div className="flex items-center gap-2 text-[var(--status-approved-ink)]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="text-sm font-bold">
              Action required — complete payment to confirm{' '}
              {paymentDueList.length === 1 ? 'your reservation' : `${paymentDueList.length} reservations`}
            </h2>
          </div>
          <div className="mt-3 divide-y divide-[var(--status-approved-border)]/70">
            {paymentDueList.map((booking) => (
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
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <CountdownTimer deadline={booking.paymentDeadline} />
                    </span>
                  </p>
                </div>
                <Link to={`/student/payment/${booking._id}`}>
                  <Button variant="primary" size="sm" className="rounded-xl">
                    Pay {formatCurrency(booking.totalPrice)}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4-Card KPI Row */}
      <div>
        <dl className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          <StatCard
            label="Pending review"
            value={stats.pending}
            hint="Max 3 active"
            icon={Clock}
            tone="violet"
            loading={loading}
          />
          <StatCard
            label="Payment due"
            value={stats.approved}
            hint="12-hour hold"
            icon={AlertTriangle}
            tone="warning"
            loading={loading}
          />
          <StatCard
            label="Confirmed"
            value={stats.confirmed}
            hint="Receipt ready"
            icon={CheckCircle2}
            tone="success"
            loading={loading}
          />
          <StatCard
            label="Cancelled"
            value={stats.cancelled}
            hint="Declined or expired"
            icon={XCircle}
            tone="danger"
            loading={loading}
          />
        </dl>
        {totalBookings > bookings.length && (
          <p className="mt-2 text-xs text-[var(--ink-tertiary)]">
            Counts reflect your latest {bookings.length} of {totalBookings} total bookings.
          </p>
        )}
      </div>

      {/* Main Balanced Two-Column Grid */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Upcoming Reservations */}
        <section className="space-y-3 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              Upcoming reservations
            </h2>
            <Link
              to="/student/my-bookings"
              className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary-text)] hover:underline"
            >
              View all history
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : error ? (
            <ErrorState title="Could not load bookings" message={error} onRetry={loadBookings} />
          ) : upcomingBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)]/75 px-6 py-14 text-center">
              <div className="relative mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)]">
                <CalendarDays className="h-7 w-7" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[var(--ink-primary)]">
                No upcoming reservations
              </h3>
              <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
                Open any campus auditorium to check its live calendar and submit your next event request.
              </p>
              <Link to="/student/auditoriums" className="mt-5">
                <Button variant="primary" size="md" className="rounded-xl">
                  <Building2 className="h-4 w-4" aria-hidden="true" />
                  Browse auditoriums
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
              {upcomingBookings.map((booking) => (
                <div
                  key={booking._id}
                  className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-[var(--surface-canvas)]/60 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                        {booking.auditorium?.name || 'Auditorium'}
                      </h3>
                      <StatusBadge status={booking.status} compact />
                    </div>
                    <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                      {formatDate(booking.bookingDate)} · {formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)} ·{' '}
                      <span className="font-mono">{shortBookingRef(booking._id)}</span>
                    </p>
                    <p className="truncate text-xs text-[var(--ink-tertiary)]">{booking.purpose}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                    {booking.status === 'approved' && (
                      <Link to={`/student/payment/${booking._id}`}>
                        <Button variant="primary" size="sm" className="rounded-xl">Pay</Button>
                      </Link>
                    )}
                    {booking.status === 'confirmed' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="rounded-xl"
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

        {/* Right: Quota Progress + Last Confirmed Booking */}
        <aside className="space-y-4 lg:col-span-4">
          {/* Pending Quota Progress Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">Pending slot quota</h2>
              <span className="font-mono-num rounded-full bg-[var(--accent-primary-subtle)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-primary-text)]">
                {stats.pending} / 3
              </span>
            </div>
            <div
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
              role="progressbar"
              aria-valuenow={stats.pending}
              aria-valuemin={0}
              aria-valuemax={3}
              aria-label="Pending booking requests used"
            >
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                style={{ width: `${pendingPct}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {stats.pending >= 3
                ? 'Limit reached. Wait for admin review or cancel a pending request to submit another.'
                : `You can submit ${3 - stats.pending} more pending request${3 - stats.pending === 1 ? '' : 's'} right now.`}
            </p>
          </div>

          {/* Last Confirmed Booking Card (Real Data) */}
          {lastConfirmed ? (
            <div className="rounded-2xl border border-[var(--status-confirmed-border)] bg-[var(--status-confirmed-bg)]/60 p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--status-confirmed-ink)]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Latest confirmed booking</span>
              </div>
              <p className="mt-2.5 text-sm font-bold text-[var(--ink-primary)]">
                {lastConfirmed.auditorium?.name || 'Auditorium'}
              </p>
              <p className="font-mono-num mt-0.5 text-xs text-[var(--ink-secondary)]">
                {formatDate(lastConfirmed.bookingDate)} · {formatTime12h(lastConfirmed.startTime)}–{formatTime12h(lastConfirmed.endTime)}
              </p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <span className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                  {formatCurrency(lastConfirmed.totalPrice)}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => setReceiptBookingId(lastConfirmed._id)}
                >
                  <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                  Receipt
                </Button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
                <Bell className="h-4 w-4 text-[var(--accent-primary-text)]" aria-hidden="true" />
                <span>Quick tip</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                After an admin approves your request, you&apos;ll get an email and live notification with a 12-hour payment link to lock your slot.
              </p>
              <Link
                to="/student/notifications"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary-text)] hover:underline"
              >
                Open notifications
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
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
