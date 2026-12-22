import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Receipt, CreditCard, XCircle, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { bookingApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { BOOKING_STATUS, STATUS_FILTERS } from '../../utils/constants';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime12h,
  shortBookingRef,
  toDateKey,
} from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import ReceiptModal from '../../components/bookings/ReceiptModal';

export default function MyBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all'); // all | upcoming | past
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const receiptParam = searchParams.get('receipt');
  const [receiptBookingId, setReceiptBookingId] = useState(receiptParam || null);

  useEffect(() => {
    if (receiptParam) setReceiptBookingId(receiptParam);
  }, [receiptParam]);

  const closeReceipt = () => {
    setReceiptBookingId(null);
    if (receiptParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('receipt');
      setSearchParams(next, { replace: true });
    }
  };

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const res = await bookingApi.getMyBookings(params);
      setBookings(res?.bookings || []);
      setPagination(
        res?.pagination || { page: 1, totalPages: 1, totalItems: (res?.bookings || []).length }
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load your bookings.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const visibleBookings = useMemo(() => {
    const q = query.trim().toLowerCase();
    const todayKey = toDateKey(new Date());
    return bookings.filter((b) => {
      if (periodFilter === 'upcoming' && toDateKey(b.bookingDate) < todayKey) return false;
      if (periodFilter === 'past' && toDateKey(b.bookingDate) >= todayKey) return false;
      if (!q) return true;
      return (
        b.auditorium?.name?.toLowerCase().includes(q) ||
        b.purpose?.toLowerCase().includes(q) ||
        String(b._id || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, query, periodFilter]);

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingApi.cancel(cancelTarget._id);
      toast.success('Booking request cancelled.');
      setCancelTarget(null);
      setSelectedBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not cancel this booking.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            My bookings
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Review every reservation request, pay approved holds, cancel eligible slots, or download receipts.
          </p>
        </div>
        <Link to="/student/auditoriums">
          <Button variant="primary" size="sm">
            New booking request
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by venue, purpose, or reference..."
            aria-label="Search my bookings"
            className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] pl-9 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/20"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--border-focus)] focus:outline-none"
          >
            {STATUS_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            aria-label="Filter by time period"
            className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--border-focus)] focus:outline-none"
          >
            <option value="all">All dates (current page)</option>
            <option value="upcoming">Upcoming only</option>
            <option value="past">Past only</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState title="Unable to load bookings" message={error} onRetry={fetchBookings} />
      ) : visibleBookings.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No bookings found"
          description={
            statusFilter || query || periodFilter !== 'all'
              ? 'No reservations match your active filters.'
              : 'You have not submitted any auditorium booking requests yet.'
          }
          action={
            <Link to="/student/auditoriums">
              <Button variant="primary" size="sm">
                Browse auditoriums
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ref / Venue</th>
                  <th className="px-4 py-3 font-semibold">Date & Slot</th>
                  <th className="px-4 py-3 font-semibold">Purpose</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-[var(--surface-canvas)]/70">
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="text-left hover:text-[var(--accent-primary)]"
                      >
                        <p className="font-medium text-[var(--ink-primary)]">
                          {booking.auditorium?.name || 'Auditorium'}
                        </p>
                        <p className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                          {shortBookingRef(booking._id)}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono-num text-xs font-medium text-[var(--ink-primary)]">
                        {formatDate(booking.bookingDate)}
                      </p>
                      <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                        {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)}
                      </p>
                    </td>
                    <td className="max-w-[220px] px-4 py-3.5">
                      <p className="truncate text-[var(--ink-secondary)]" title={booking.purpose}>
                        {booking.purpose}
                      </p>
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-3.5 font-medium text-[var(--ink-primary)]">
                      {formatCurrency(booking.totalPrice)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={booking.status} compact />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {booking.status === 'approved' && (
                          <Link to={`/student/payment/${booking._id}`}>
                            <Button variant="primary" size="sm">
                              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                              Pay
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
                        {(booking.status === 'pending' || booking.status === 'approved') && (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => setCancelTarget(booking)}
                          >
                            Cancel
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedBooking(booking)}
                        >
                          Details
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-[var(--border-subtle)] md:hidden">
            {visibleBookings.map((booking) => (
              <div key={booking._id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[var(--ink-primary)]">
                      {booking.auditorium?.name || 'Auditorium'}
                    </p>
                    <p className="font-mono-num text-xs text-[var(--ink-tertiary)]">
                      {shortBookingRef(booking._id)} · {formatDate(booking.bookingDate)}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} compact />
                </div>
                <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)} ·{' '}
                  <strong className="text-[var(--ink-primary)]">{formatCurrency(booking.totalPrice)}</strong>
                </p>
                <p className="line-clamp-2 text-xs text-[var(--ink-secondary)]">{booking.purpose}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {booking.status === 'approved' && (
                    <Link to={`/student/payment/${booking._id}`}>
                      <Button variant="primary" size="sm">Pay now</Button>
                    </Link>
                  )}
                  {booking.status === 'confirmed' && (
                    <Button variant="secondary" size="sm" onClick={() => setReceiptBookingId(booking._id)}>
                      Receipt
                    </Button>
                  )}
                  {(booking.status === 'pending' || booking.status === 'approved') && (
                    <Button variant="dangerOutline" size="sm" onClick={() => setCancelTarget(booking)}>
                      Cancel
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setSelectedBooking(booking)}>
                    Details
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
              <span className="font-mono-num">
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total)
              </span>
              <div className="flex gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Booking Details Modal */}
      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Booking details"
        description={selectedBooking ? `Reference ${shortBookingRef(selectedBooking._id)}` : ''}
        footer={
          selectedBooking && (
            <>
              <Button variant="secondary" onClick={() => setSelectedBooking(null)}>
                Close
              </Button>
              {selectedBooking.status === 'approved' && (
                <Link to={`/student/payment/${selectedBooking._id}`}>
                  <Button variant="primary">Complete payment</Button>
                </Link>
              )}
              {selectedBooking.status === 'confirmed' && (
                <Button
                  variant="primary"
                  onClick={() => {
                    const id = selectedBooking._id;
                    setSelectedBooking(null);
                    setReceiptBookingId(id);
                  }}
                >
                  View receipt
                </Button>
              )}
            </>
          )
        }
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <StatusBadge status={selectedBooking.status} />
              <span className="font-mono-num text-lg font-bold text-[var(--accent-primary)]">
                {formatCurrency(selectedBooking.totalPrice)}
              </span>
            </div>
            <p className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-primary)]">Next step:</strong>{' '}
              {BOOKING_STATUS[selectedBooking.status]?.nextStep}
            </p>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Auditorium</dt>
                <dd className="font-medium text-[var(--ink-primary)]">
                  {selectedBooking.auditorium?.name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Event Date</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {formatDate(selectedBooking.bookingDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Time Window</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {formatTime12h(selectedBooking.startTime)} – {formatTime12h(selectedBooking.endTime)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Submitted</dt>
                <dd className="text-[var(--ink-primary)]">{formatDateTime(selectedBooking.createdAt)}</dd>
              </div>
              {selectedBooking.paymentDeadline && selectedBooking.status === 'approved' && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[var(--status-approved-ink)]">Payment Deadline</dt>
                  <dd className="font-mono-num font-semibold text-[var(--status-approved-ink)]">
                    {formatDateTime(selectedBooking.paymentDeadline)}
                  </dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="text-xs text-[var(--ink-tertiary)]">Event Purpose</dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--ink-primary)]">
                  {selectedBooking.purpose}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        title="Cancel booking request?"
        description="This action cannot be undone and releases any held slot back to the campus schedule."
        footer={
          <>
            <Button variant="secondary" disabled={cancelling} onClick={() => setCancelTarget(null)}>
              Keep booking
            </Button>
            <Button variant="danger" loading={cancelling} onClick={handleCancelBooking}>
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Yes, cancel booking
            </Button>
          </>
        }
      >
        {cancelTarget && (
          <p className="text-sm text-[var(--ink-secondary)]">
            You are about to cancel <strong className="text-[var(--ink-primary)]">{cancelTarget.auditorium?.name}</strong> on{' '}
            <span className="font-mono-num">{formatDate(cancelTarget.bookingDate)}</span> ({formatTime12h(cancelTarget.startTime)} – {formatTime12h(cancelTarget.endTime)}).
          </p>
        )}
      </Modal>

      <ReceiptModal
        bookingId={receiptBookingId}
        open={Boolean(receiptBookingId)}
        onClose={closeReceipt}
      />
    </div>
  );
}
