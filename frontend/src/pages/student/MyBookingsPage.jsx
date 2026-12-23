import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Receipt,
  CreditCard,
  XCircle,
  CalendarDays,
  Building2,
  Clock,
  FileText,
  Filter,
  Calendar,
} from 'lucide-react';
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
import PageHeader from '../../components/ui/PageHeader';
import Pagination from '../../components/ui/Pagination';
import CustomDropdown from '../../components/ui/CustomDropdown';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import ReceiptModal from '../../components/bookings/ReceiptModal';

const PERIOD_OPTIONS = [
  { value: 'all', label: 'All dates', description: 'Current page results' },
  { value: 'upcoming', label: 'Upcoming only', description: 'Today & future events' },
  { value: 'past', label: 'Past only', description: 'Completed dates' },
];

const NEXT_STEP_TONES = {
  confirmed: 'border-[var(--status-confirmed-border)] bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]',
  approved: 'border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]',
  pending: 'border-[var(--status-pending-border)] bg-[var(--status-pending-bg)] text-[var(--status-pending-ink)]',
  cancelled: 'border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-ink)]',
};

export default function MyBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [periodFilter, setPeriodFilter] = useState('all');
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
      <PageHeader
        title="My bookings"
        description="Review every reservation request, pay approved holds, cancel eligible slots, or download receipts."
        action={
          <Link to="/student/auditoriums">
            <Button variant="primary" size="sm" className="rounded-xl">
              New booking request
            </Button>
          </Link>
        }
      />

      {/* Toolbar with Custom Animated Dropdowns */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5 shadow-[var(--shadow-xs)] sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter current page by venue, purpose, or ref…"
            aria-label="Search my bookings"
            className="h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] pl-10 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
          />
        </div>
        <div className="sm:col-span-3">
          <CustomDropdown
            value={statusFilter}
            options={STATUS_FILTERS}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            icon={Filter}
            menuAlign="right"
            buttonClassName="rounded-xl bg-[var(--surface-canvas)]"
          />
        </div>
        <div className="sm:col-span-3">
          <CustomDropdown
            value={periodFilter}
            options={PERIOD_OPTIONS}
            onChange={setPeriodFilter}
            icon={Calendar}
            menuAlign="right"
            buttonClassName="rounded-xl bg-[var(--surface-canvas)]"
          />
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
              <Button variant="primary" size="sm" className="rounded-xl">
                Browse auditoriums
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xs)]">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/65 text-xs font-semibold text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-5 py-3.5">Ref / Venue</th>
                  <th className="px-4 py-3.5">Date & slot</th>
                  <th className="px-4 py-3.5">Purpose</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleBookings.map((booking) => (
                  <tr
                    key={booking._id}
                    className="transition-colors hover:bg-[var(--surface-canvas)]/70"
                  >
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedBooking(booking)}
                        className="text-left transition-colors hover:text-[var(--accent-primary)]"
                      >
                        <p className="font-semibold text-[var(--ink-primary)]">
                          {booking.auditorium?.name || 'Auditorium'}
                        </p>
                        <p className="font-mono mt-0.5 text-xs text-[var(--ink-tertiary)]">
                          {shortBookingRef(booking._id)}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-mono-num text-xs font-semibold text-[var(--ink-primary)]">
                        {formatDate(booking.bookingDate)}
                      </p>
                      <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                        {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)}
                      </p>
                    </td>
                    <td className="max-w-[220px] px-4 py-4">
                      <p className="truncate text-[var(--ink-secondary)]" title={booking.purpose}>
                        {booking.purpose}
                      </p>
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-4 font-bold text-[var(--ink-primary)]">
                      {formatCurrency(booking.totalPrice)}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={booking.status} compact />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {booking.status === 'approved' && (
                          <Link to={`/student/payment/${booking._id}`}>
                            <Button variant="primary" size="sm" className="rounded-lg">
                              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                              Pay
                            </Button>
                          </Link>
                        )}
                        {booking.status === 'confirmed' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="rounded-lg"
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
                            className="rounded-lg"
                            onClick={() => setCancelTarget(booking)}
                          >
                            Cancel
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="rounded-lg"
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

          {/* Mobile & Tablet Card List */}
          <div className="divide-y divide-[var(--border-subtle)] lg:hidden">
            {visibleBookings.map((booking) => (
              <div key={booking._id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--ink-primary)]">
                      {booking.auditorium?.name || 'Auditorium'}
                    </p>
                    <p className="font-mono text-xs text-[var(--ink-tertiary)]">
                      {shortBookingRef(booking._id)} · {formatDate(booking.bookingDate)}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} compact />
                </div>
                <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)} ·{' '}
                  <strong className="text-[var(--ink-primary)]">{formatCurrency(booking.totalPrice)}</strong>
                </p>
                <p className="line-clamp-2 break-words [overflow-wrap:anywhere] text-xs text-[var(--ink-secondary)]">
                  {booking.purpose}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {booking.status === 'approved' && (
                    <Link to={`/student/payment/${booking._id}`}>
                      <Button variant="primary" size="sm">Pay now</Button>
                    </Link>
                  )}
                  {booking.status === 'confirmed' && (
                    <Button variant="secondary" size="sm" onClick={() => setReceiptBookingId(booking._id)}>
                      <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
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

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Upgraded Booking Details Modal — ZERO Horizontal Overflow! */}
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
                  <Receipt className="h-4 w-4" aria-hidden="true" />
                  View receipt
                </Button>
              )}
            </>
          )
        }
      >
        {selectedBooking && (
          <div className="min-w-0 space-y-4 overflow-x-hidden text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <StatusBadge status={selectedBooking.status} />
              <span className="font-mono-num text-xl font-bold text-[var(--accent-primary)]">
                {formatCurrency(selectedBooking.totalPrice)}
              </span>
            </div>

            <div
              className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                NEXT_STEP_TONES[selectedBooking.status] || NEXT_STEP_TONES.pending
              }`}
            >
              <strong className="font-bold">Next step:</strong>{' '}
              {BOOKING_STATUS[selectedBooking.status]?.nextStep}
            </div>

            {/* Structured 2x2 Info Grid with Lucide Icons */}
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-tertiary)]">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Auditorium
                </dt>
                <dd className="mt-1 truncate font-semibold text-[var(--ink-primary)]">
                  {selectedBooking.auditorium?.name || '—'}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-tertiary)]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Event date
                </dt>
                <dd className="font-mono-num mt-1 font-semibold text-[var(--ink-primary)]">
                  {formatDate(selectedBooking.bookingDate)}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-tertiary)]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Time window
                </dt>
                <dd className="font-mono-num mt-1 font-semibold text-[var(--ink-primary)]">
                  {formatTime12h(selectedBooking.startTime)} – {formatTime12h(selectedBooking.endTime)}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-tertiary)]">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Submitted
                </dt>
                <dd className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                  {formatDateTime(selectedBooking.createdAt)}
                </dd>
              </div>
            </dl>

            {selectedBooking.paymentDeadline && selectedBooking.status === 'approved' && (
              <div className="rounded-xl border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-4 py-2.5 text-xs text-[var(--status-approved-ink)]">
                <strong>Payment deadline:</strong>{' '}
                <span className="font-mono-num font-semibold">
                  {formatDateTime(selectedBooking.paymentDeadline)}
                </span>
              </div>
            )}

            {/* Event Purpose — Safe wrapping prevents horizontal scroll! */}
            <div className="min-w-0">
              <p className="mb-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
                Event purpose
              </p>
              <div className="max-h-28 overflow-y-auto overflow-x-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5 text-sm leading-relaxed text-[var(--ink-primary)] break-words [overflow-wrap:anywhere]">
                {selectedBooking.purpose}
              </div>
            </div>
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
