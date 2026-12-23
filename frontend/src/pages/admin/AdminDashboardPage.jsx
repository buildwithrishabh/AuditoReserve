import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  PlusCircle,
  ClipboardList,
  Building2,
  CalendarDays,
  Clock,
  IndianRupee,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { auditoriumApi, bookingApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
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
import Modal from '../../components/ui/Modal';
import PageHeader from '../../components/ui/PageHeader';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [totalBookings, setTotalBookings] = useState(0);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionTarget, setActionTarget] = useState(null);
  const [processing, setProcessing] = useState(false);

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

  const executeDecision = async () => {
    if (!actionTarget) return;
    setProcessing(true);
    try {
      const { booking, nextStatus } = actionTarget;
      const res = await bookingApi.updateStatus(booking._id, nextStatus);
      toast.success(
        res?.message ||
          (nextStatus === 'approved'
            ? 'Booking approved and payment request sent.'
            : 'Booking request declined.')
      );
      setActionTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update booking status.'));
    } finally {
      setProcessing(false);
    }
  };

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
    <div className="flex flex-col gap-6 sm:gap-7">
      <PageHeader
        title="Operations overview"
        description="Review incoming booking requests, monitor active payment holds, and manage campus venues."
        action={
          <Link to="/admin/auditoriums/new">
            <Button variant="primary" size="sm" className="rounded-xl">
              <PlusCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              Add venue
            </Button>
          </Link>
        }
      />

      {/* Operations KPI Strip (placed after pending queue on mobile so approvals stay first) */}
      <div className="order-2 lg:order-1">
        <dl className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)] min-[480px]:grid-cols-2 min-[480px]:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-4 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <ClipboardList className="h-3.5 w-3.5 text-[var(--accent-primary-text)]" strokeWidth={1.75} aria-hidden="true" />
              Pending review
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {loading ? '—' : metrics.pending}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">Needs decision</p>
          </div>

          <div className="border-t border-[var(--border-subtle)] p-4 min-[480px]:border-l min-[480px]:border-t-0 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <Clock className="h-3.5 w-3.5 text-[var(--status-approved-ink)]" strokeWidth={1.75} aria-hidden="true" />
              Awaiting payment
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--status-approved-ink)]">
              {loading ? '—' : metrics.approved}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">12-hour holds</p>
          </div>

          <div className="border-t border-[var(--border-subtle)] p-4 lg:border-t-0 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <IndianRupee className="h-3.5 w-3.5 text-[var(--status-confirmed-ink)]" strokeWidth={1.75} aria-hidden="true" />
              Confirmed value
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {loading ? '—' : formatCurrency(metrics.confirmedValue)}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">
              {loading ? '' : `${metrics.confirmed} confirmed`}
            </p>
          </div>

          <div className="border-t border-[var(--border-subtle)] p-4 min-[480px]:border-l lg:border-t-0 sm:p-5">
            <dt className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <Building2 className="h-3.5 w-3.5 text-[var(--accent-secondary)]" strokeWidth={1.75} aria-hidden="true" />
              Active venues
            </dt>
            <dd className="font-mono-num mt-2 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              {loading ? '—' : venues.length}
            </dd>
            <p className="mt-0.5 text-xs text-[var(--ink-tertiary)]">Published halls</p>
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
        <div className="order-1 grid grid-cols-1 gap-7 lg:order-2 lg:grid-cols-12">
          {/* Actionable Pending Queue */}
          <section className="space-y-3 lg:col-span-7 xl:col-span-8">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Pending review queue
              </h2>
              <Link
                to="/admin/bookings?status=pending"
                className="group inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary-text)] hover:underline"
              >
                Open full queue
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <TableSkeleton rows={4} />
            ) : pendingQueue.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="Queue is clear"
                description="No booking requests are waiting for review right now."
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
                {pendingQueue.map((booking) => (
                  <li key={booking._id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--ink-primary)]">
                          {booking.auditorium?.name || 'Auditorium'}{' '}
                          <span className="font-mono-num text-xs font-normal text-[var(--ink-tertiary)]">
                            {shortBookingRef(booking._id)}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                          {booking.user?.name || 'Student'} ·{' '}
                          <span className="font-mono-num">
                            {formatDate(booking.bookingDate)} ({formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)})
                          </span>
                        </p>
                        <p className="mt-1 line-clamp-1 text-xs text-[var(--ink-tertiary)]">
                          {booking.purpose}
                        </p>
                      </div>
                      <span className="font-mono-num shrink-0 text-sm font-semibold text-[var(--ink-primary)]">
                        {formatCurrency(booking.totalPrice)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        className="rounded-xl"
                        onClick={() => setActionTarget({ booking, nextStatus: 'approved' })}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        className="rounded-xl"
                        onClick={() => setActionTarget({ booking, nextStatus: 'cancelled' })}
                      >
                        Decline
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Upcoming Confirmed Schedule */}
          <section className="space-y-3 lg:col-span-5 xl:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Upcoming events
              </h2>
              <Link
                to="/admin/auditoriums"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Manage venues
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
              <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
                {upcomingConfirmed.map((booking) => (
                  <li key={booking._id} className="space-y-1 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[var(--ink-primary)]">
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

      {/* Quick Approve / Decline Confirmation */}
      <Modal
        open={Boolean(actionTarget)}
        onClose={() => !processing && setActionTarget(null)}
        title={
          actionTarget?.nextStatus === 'approved'
            ? 'Approve this booking request?'
            : 'Decline this booking request?'
        }
        description={
          actionTarget?.nextStatus === 'approved'
            ? 'Approving creates a Razorpay order, notifies the student with a 12-hour deadline, and declines overlapping pending requests.'
            : 'Declining marks this request cancelled and notifies the student.'
        }
        footer={
          <>
            <Button variant="secondary" disabled={processing} onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            {actionTarget?.nextStatus === 'approved' ? (
              <Button variant="primary" loading={processing} onClick={executeDecision}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm approval
              </Button>
            ) : (
              <Button variant="danger" loading={processing} onClick={executeDecision}>
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Confirm decline
              </Button>
            )}
          </>
        }
      >
        {actionTarget && (
          <div className="space-y-3 text-sm text-[var(--ink-secondary)]">
            <p>
              <strong className="text-[var(--ink-primary)]">{actionTarget.booking.auditorium?.name}</strong> for{' '}
              <strong className="text-[var(--ink-primary)]">{actionTarget.booking.user?.name}</strong> on{' '}
              <span className="font-mono-num">{formatDate(actionTarget.booking.bookingDate)}</span> (
              {formatTime12h(actionTarget.booking.startTime)}–{formatTime12h(actionTarget.booking.endTime)}).
            </p>
            <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-tertiary)]">Amount</span>
                <span className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                  {formatCurrency(actionTarget.booking.totalPrice)}
                </span>
              </div>
              {actionTarget.booking.purpose && (
                <p className="border-t border-[var(--border-subtle)] pt-1.5 break-words text-[var(--ink-primary)]">
                  <span className="text-[var(--ink-tertiary)]">Purpose: </span>
                  {actionTarget.booking.purpose}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
