import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  XCircle,
  Receipt,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
} from 'lucide-react';
import { auditoriumApi, bookingApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { STATUS_FILTERS } from '../../utils/constants';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime12h,
  shortBookingRef,
} from '../../utils/formatters';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import ReceiptModal from '../../components/bookings/ReceiptModal';

export default function AdminBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const initialStatus = searchParams.get('status') || '';
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [auditoriumFilter, setAuditoriumFilter] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [venues, setVenues] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [detailBooking, setDetailBooking] = useState(null);
  const [actionTarget, setActionTarget] = useState(null); // { booking, nextStatus }
  const [processing, setProcessing] = useState(false);
  const [receiptBookingId, setReceiptBookingId] = useState(null);

  useEffect(() => {
    auditoriumApi
      .getAll()
      .then((res) => setVenues(res?.auditoriums || []))
      .catch(() => {});
  }, []);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (auditoriumFilter) params.auditoriumId = auditoriumFilter;
      const res = await bookingApi.getAll(params);
      setBookings(res?.bookings || []);
      setPagination(
        res?.pagination || { page: 1, totalPages: 1, totalItems: (res?.bookings || []).length }
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load booking queue.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, auditoriumFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusFilterChange = (val) => {
    setStatusFilter(val);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (val) next.set('status', val);
    else next.delete('status');
    setSearchParams(next, { replace: true });
  };

  const visibleBookings = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.auditorium?.name?.toLowerCase().includes(q) ||
        b.user?.name?.toLowerCase().includes(q) ||
        b.user?.email?.toLowerCase().includes(q) ||
        b.purpose?.toLowerCase().includes(q) ||
        String(b._id || '').toLowerCase().includes(q)
    );
  }, [bookings, query]);

  const executeAction = async () => {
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
      setDetailBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update booking status.'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Booking management
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Review pending requests, inspect details, approve slots to trigger 12-hour Razorpay payment holds, or decline requests.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5 sm:grid-cols-12">
        <div className="relative sm:col-span-5">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-tertiary)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, email, venue, or ref..."
            aria-label="Search bookings"
            className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] pl-9 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--border-focus)] focus:outline-none focus:ring-2 focus:ring-[var(--border-focus)]/20"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => handleStatusFilterChange(e.target.value)}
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
        <div className="sm:col-span-4">
          <select
            value={auditoriumFilter}
            onChange={(e) => {
              setAuditoriumFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by auditorium"
            className="h-10 w-full rounded-md border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--border-focus)] focus:outline-none"
          >
            <option value="">All auditoriums</option>
            {venues.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState title="Unable to load bookings" message={error} onRetry={fetchBookings} />
      ) : visibleBookings.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching bookings"
          description="No reservations match the selected status, venue, or search filter."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 text-xs font-medium text-[var(--ink-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ref / Requester</th>
                  <th className="px-4 py-3 font-semibold">Venue</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {visibleBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-[var(--surface-canvas)]/70">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {booking.user?.name || 'Student'}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {booking.user?.email} ·{' '}
                        <span className="font-mono-num text-[var(--ink-tertiary)]">
                          {shortBookingRef(booking._id)}
                        </span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--ink-primary)]">
                        {booking.auditorium?.name || '—'}
                      </p>
                      <p className="max-w-[200px] truncate text-xs text-[var(--ink-tertiary)]" title={booking.purpose}>
                        {booking.purpose}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-mono-num text-xs font-medium text-[var(--ink-primary)]">
                        {formatDate(booking.bookingDate)}
                      </p>
                      <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                        {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)}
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
                        {booking.status === 'pending' && (
                          <>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setActionTarget({ booking, nextStatus: 'approved' })}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setActionTarget({ booking, nextStatus: 'cancelled' })}
                            >
                              Decline
                            </Button>
                          </>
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailBooking(booking)}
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

          {/* Mobile / Tablet cards */}
          <div className="divide-y divide-[var(--border-subtle)] lg:hidden">
            {visibleBookings.map((booking) => (
              <div key={booking._id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[var(--ink-primary)]">
                      {booking.auditorium?.name || 'Auditorium'}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {booking.user?.name} · {shortBookingRef(booking._id)}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} compact />
                </div>
                <p className="font-mono-num text-xs text-[var(--ink-secondary)]">
                  {formatDate(booking.bookingDate)} · {formatTime12h(booking.startTime)}–{formatTime12h(booking.endTime)} ·{' '}
                  <strong className="text-[var(--ink-primary)]">{formatCurrency(booking.totalPrice)}</strong>
                </p>
                <p className="line-clamp-2 text-xs text-[var(--ink-secondary)]">{booking.purpose}</p>
                <div className="flex flex-wrap gap-2">
                  {booking.status === 'pending' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setActionTarget({ booking, nextStatus: 'approved' })}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setActionTarget({ booking, nextStatus: 'cancelled' })}
                      >
                        Decline
                      </Button>
                    </>
                  )}
                  {booking.status === 'confirmed' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setReceiptBookingId(booking._id)}
                    >
                      Receipt
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setDetailBooking(booking)}>
                    Details
                  </Button>
                </div>
              </div>
            ))}
          </div>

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

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title="Reservation review"
        description={detailBooking ? `Reference ${shortBookingRef(detailBooking._id)}` : ''}
        footer={
          detailBooking && (
            <>
              <Button variant="secondary" onClick={() => setDetailBooking(null)}>
                Close
              </Button>
              {detailBooking.status === 'pending' && (
                <>
                  <Button
                    variant="dangerOutline"
                    onClick={() => {
                      const target = detailBooking;
                      setDetailBooking(null);
                      setActionTarget({ booking: target, nextStatus: 'cancelled' });
                    }}
                  >
                    Decline request
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => {
                      const target = detailBooking;
                      setDetailBooking(null);
                      setActionTarget({ booking: target, nextStatus: 'approved' });
                    }}
                  >
                    Approve request
                  </Button>
                </>
              )}
            </>
          )
        }
      >
        {detailBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <StatusBadge status={detailBooking.status} />
              <span className="font-mono-num text-lg font-bold text-[var(--accent-primary)]">
                {formatCurrency(detailBooking.totalPrice)}
              </span>
            </div>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Requester</dt>
                <dd className="font-medium text-[var(--ink-primary)]">{detailBooking.user?.name}</dd>
                <dd className="text-xs text-[var(--ink-secondary)]">{detailBooking.user?.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Auditorium</dt>
                <dd className="font-medium text-[var(--ink-primary)]">{detailBooking.auditorium?.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Event Date</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {formatDate(detailBooking.bookingDate)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Time Slot</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {formatTime12h(detailBooking.startTime)} – {formatTime12h(detailBooking.endTime)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--ink-tertiary)]">Submitted</dt>
                <dd className="text-[var(--ink-primary)]">{formatDateTime(detailBooking.createdAt)}</dd>
              </div>
              {detailBooking.paymentDeadline && (
                <div>
                  <dt className="text-xs text-[var(--ink-tertiary)]">Payment Deadline</dt>
                  <dd className="font-mono-num text-[var(--ink-primary)]">
                    {formatDateTime(detailBooking.paymentDeadline)}
                  </dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="text-xs text-[var(--ink-tertiary)]">Event Purpose</dt>
                <dd className="mt-0.5 leading-relaxed text-[var(--ink-primary)]">
                  {detailBooking.purpose}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      {/* Approve / Decline Confirmation Modal */}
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
            ? 'Approving creates a Razorpay order, notifies the student with a 12-hour payment deadline, and automatically declines overlapping pending requests.'
            : 'Declining marks this request cancelled and notifies the student by email and in-app.'
        }
        footer={
          <>
            <Button variant="secondary" disabled={processing} onClick={() => setActionTarget(null)}>
              Cancel
            </Button>
            {actionTarget?.nextStatus === 'approved' ? (
              <Button variant="primary" loading={processing} onClick={executeAction}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm approval
              </Button>
            ) : (
              <Button variant="danger" loading={processing} onClick={executeAction}>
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
              {formatTime12h(actionTarget.booking.startTime)} – {formatTime12h(actionTarget.booking.endTime)}).
            </p>
            {actionTarget.nextStatus === 'cancelled' && (
              <p className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3 text-xs text-[var(--ink-tertiary)]">
                Note: The backend status endpoint accepts status changes only (no decline-reason field is stored by the API).
              </p>
            )}
          </div>
        )}
      </Modal>

      <ReceiptModal
        bookingId={receiptBookingId}
        open={Boolean(receiptBookingId)}
        onClose={() => setReceiptBookingId(null)}
      />
    </div>
  );
}
