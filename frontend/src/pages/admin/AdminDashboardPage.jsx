import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PlusCircle, ClipboardList, Building2, CalendarDays, Clock, IndianRupee } from 'lucide-react';
import { auditoriumApi, bookingApi } from '../../api/endpoints';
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
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';

export default function AdminDashboardPage() {
  const [bookings, setBookings] = useState([]);
  const [totalBookings, setTotalBookings] = useState(0);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bookingsRes, venuesRes] = await Promise.all([
        bookingApi.getAll({ page: 1, limit: 100 }),
        auditoriumApi.getAll(),
      ]);
      setBookings(bookingsRes?.bookings || []);
      setTotalBookings(bookingsRes?.pagination?.totalItems ?? (bookingsRes?.bookings || []).length);
      setVenues(venuesRes?.auditoriums || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin overview data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const metrics = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let confirmed = 0;
    let confirmedValue = 0;
    for (const b of bookings) {
      if (b.status === 'pending') pending += 1;
      if (b.status === 'approved') approved += 1;
      if (b.status === 'confirmed') {
        confirmed += 1;
        confirmedValue += Number(b.totalPrice || 0);
      }
    }
    return { pending, approved, confirmed, confirmedValue };
  }, [bookings]);

  const pendingQueue = useMemo(
    () => bookings.filter((b) => b.status === 'pending').slice(0, 6),
    [bookings]
  );

  const upcomingConfirmed = useMemo(() => {
    const todayKey = toDateKey(new Date());
    return bookings
      .filter((b) => b.status === 'confirmed' && toDateKey(b.bookingDate) >= todayKey)
      .sort((a, b) => new Date(a.bookingDate) - new Date(b.bookingDate))
      .slice(0, 5);
  }, [bookings]);

  const isTruncated = totalBookings > bookings.length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Operations overview"
        description="Monitor pending requests, confirmed schedule load, and campus venue inventory."
        action={
          <>
            <Link to="/admin/bookings">
              <Button variant="secondary" size="sm">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                Review queue
              </Button>
            </Link>
            <Link to="/admin/auditoriums/new">
              <Button variant="primary" size="sm">
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Add auditorium
              </Button>
            </Link>
          </>
        }
      />

      {/* Operations KPI Strip (distinct from student cards) */}
      <div>
        <dl className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] min-[480px]:grid-cols-2 min-[480px]:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-4 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <ClipboardList className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              Pending review
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {loading ? '—' : metrics.pending}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">Awaiting decision</p>
          </div>

          <div className="border-t border-[var(--border-subtle)] p-4 min-[480px]:border-l min-[480px]:border-t-0 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--status-approved-ink)]" aria-hidden="true" />
              Awaiting payment
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--status-approved-ink)]">
              {loading ? '—' : metrics.approved}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">12-hour holds active</p>
          </div>

          <div className="border-t border-[var(--border-subtle)] p-4 lg:border-t-0 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <IndianRupee className="h-3.5 w-3.5 text-[var(--status-confirmed-ink)]" aria-hidden="true" />
              Confirmed value
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {loading ? '—' : formatCurrency(metrics.confirmedValue)}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">
              {loading ? '' : `${metrics.confirmed} confirmed booking${metrics.confirmed === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="border-t border-[var(--border-subtle)] p-4 min-[480px]:border-l lg:border-t-0 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <Building2 className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
              Active venues
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {loading ? '—' : venues.length}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">Published on portal</p>
          </div>
        </dl>
        {isTruncated && (
          <p className="mt-2 text-xs text-[var(--ink-tertiary)]">
            Counts reflect the latest {bookings.length} of {totalBookings} total bookings returned by the API.
          </p>
        )}
      </div>

      {error && <ErrorState title="Could not load dashboard" message={error} onRetry={loadData} />}

      {!error && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Pending Queue Preview */}
          <section className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Pending review queue
              </h2>
              <Link
                to="/admin/bookings?status=pending"
                className="inline-flex items-center gap-1 text-sm font-medium text-[var(--accent-primary)] hover:underline"
              >
                Open full queue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <TableSkeleton rows={4} />
            ) : pendingQueue.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="Queue is clear"
                description="No booking requests are currently waiting for administrative review."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
                {pendingQueue.map((booking) => (
                  <li key={booking._id} className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {booking.auditorium?.name || 'Auditorium'}{' '}
                        <span className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                          {shortBookingRef(booking._id)}
                        </span>
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {booking.user?.name || 'Student'} ·{' '}
                        <span className="font-mono-num">
                          {formatDate(booking.bookingDate)} ({formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)})
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-mono-num text-sm font-medium text-[var(--ink-primary)]">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                      <Link to={`/admin/bookings?status=pending`}>
                        <Button variant="secondary" size="sm">
                          Review
                        </Button>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Upcoming Confirmed */}
          <section className="space-y-3 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Upcoming events
              </h2>
              <Link
                to="/admin/auditoriums"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Venues
              </Link>
            </div>

            {loading ? (
              <TableSkeleton rows={3} />
            ) : upcomingConfirmed.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming confirmed events"
                description="Confirmed bookings for today and future dates will appear here."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
                {upcomingConfirmed.map((booking) => (
                  <li key={booking._id} className="space-y-1 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                        {booking.auditorium?.name}
                      </p>
                      <StatusBadge status="confirmed" compact />
                    </div>
                    <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                      {formatDate(booking.bookingDate)} · {formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)}
                    </p>
                    <p className="truncate text-xs text-[var(--ink-tertiary)]">
                      {booking.user?.name} — {booking.purpose}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
