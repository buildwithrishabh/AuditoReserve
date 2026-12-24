import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
} from 'lucide-react';
import { paymentApi } from '../../api/endpoints';
import { createIdempotencyKey } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { loadRazorpayScript } from '../../utils/loadRazorpay';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime12h,
  getCountdown,
  shortBookingRef,
} from '../../utils/formatters';
import Button from '../../components/ui/Button';
import CountdownTimer from '../../components/ui/CountdownTimer';
import { ErrorState, LoadingScreen } from '../../components/ui/Feedback';

export default function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paidSuccess, setPaidSuccess] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  const orderIdempotencyKeyRef = useRef(null);
  const verifyIdempotencyKeyRef = useRef(null);

  useEffect(() => {
    orderIdempotencyKeyRef.current = null;
    verifyIdempotencyKeyRef.current = null;
  }, [bookingId]);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    setIsExpired(false);
    try {
      if (!orderIdempotencyKeyRef.current) {
        orderIdempotencyKeyRef.current = createIdempotencyKey(`order_${bookingId}`);
      }
      const res = await paymentApi.createOrder(bookingId, orderIdempotencyKeyRef.current);
      setOrderData(res);
      const cd = getCountdown(res?.booking?.paymentDeadline);
      setIsExpired(Boolean(cd?.expired));
    } catch (err) {
      setError(extractErrorMessage(err, 'Payment order could not be initialized.'));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handlePayNow = async () => {
    if (!orderData?.order || !orderData?.key) {
      toast.error('Razorpay checkout configuration is missing from the server response.');
      return;
    }

    setPaying(true);
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setPaying(false);
      toast.error('Could not load Razorpay Checkout script. Check your network connection.');
      return;
    }

    const rzp = new window.Razorpay({
      key: orderData.key,
      amount: orderData.order.amount,
      currency: orderData.order.currency || 'INR',
      name: 'AuditoReserve',
      description: `Booking ${shortBookingRef(bookingId)}`,
      order_id: orderData.order.id,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
      },
      theme: {
        color: '#4F46E5',
      },
      handler: async (response) => {
        setPaying(false);
        setVerifying(true);
        try {
          if (!verifyIdempotencyKeyRef.current) {
            verifyIdempotencyKeyRef.current = createIdempotencyKey(`verify_${bookingId}`);
          }
          await paymentApi.verify(
            {
              bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
            verifyIdempotencyKeyRef.current
          );
          setPaidSuccess(true);
          toast.success('Payment verified! Your auditorium booking is confirmed.', 'Confirmed');
        } catch (verifyErr) {
          toast.error(
            extractErrorMessage(
              verifyErr,
              'Payment signature verification failed. Please contact administration if money was debited.'
            )
          );
        } finally {
          setVerifying(false);
        }
      },
      modal: {
        ondismiss: () => {
          setPaying(false);
          toast.info('Payment checkout was closed before completion.');
        },
      },
    });

    rzp.on('payment.failed', (failure) => {
      setPaying(false);
      toast.error(failure?.error?.description || 'Payment failed. Please try again.');
    });

    rzp.open();
  };

  if (loading) {
    return <LoadingScreen label="Preparing secure payment order..." />;
  }

  if (paidSuccess) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[var(--status-confirmed-border)] bg-[var(--surface-elevated)] p-8 text-center shadow-[var(--shadow-xs)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]">
          <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
          Reservation confirmed
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Your payment has been verified and your slot is locked on the campus schedule. You can now view or download your official PDF receipt.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button variant="primary" className="rounded-xl" onClick={() => navigate(`/student/my-bookings?receipt=${bookingId}`)}>
            View & download receipt
          </Button>
          <Link to="/student/dashboard">
            <Button variant="secondary" className="rounded-xl">Back to dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (error || !orderData?.booking) {
    return (
      <div className="max-w-xl space-y-4">
        <Link
          to="/student/my-bookings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to my bookings
        </Link>
        <ErrorState
          title="Payment unavailable"
          message={error || 'This booking is not eligible for payment.'}
          onRetry={loadOrder}
        />
      </div>
    );
  }

  const booking = orderData.booking;

  return (
    <div className="max-w-2xl space-y-6">
      <Link
        to="/student/my-bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        Back to my bookings
      </Link>

      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
          Complete your payment
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Booking reference <span className="font-mono-num font-semibold">{shortBookingRef(booking._id)}</span>
        </p>
      </div>

      {booking.paymentDeadline && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm ${
            isExpired
              ? 'border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-ink)]'
              : 'border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            {isExpired ? (
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Clock className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            {isExpired ? 'Payment deadline has expired' : 'Payment deadline countdown'}
          </span>
          <CountdownTimer
            deadline={booking.paymentDeadline}
            expiredLabel={formatDateTime(booking.paymentDeadline)}
            onExpire={() => setIsExpired(true)}
            className="font-mono-num font-semibold"
          />
        </div>
      )}

      <div className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)]">
        {/* Amount & Venue anchored at the top for instant payment clarity */}
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--ink-tertiary)]">Total payable</p>
            {booking.auditorium?.name && (
              <p className="mt-0.5 truncate text-sm font-semibold text-[var(--ink-primary)]">
                {booking.auditorium.name}
              </p>
            )}
          </div>
          <span className="font-mono-num text-2xl font-bold tracking-tight text-[var(--accent-primary)] sm:text-3xl">
            {formatCurrency(booking.totalPrice, orderData.order?.currency)}
          </span>
        </div>

        <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[var(--ink-tertiary)]">Event Date</dt>
            <dd className="font-mono-num mt-0.5 font-medium text-[var(--ink-primary)]">
              {formatDate(booking.bookingDate)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-tertiary)]">Time Window</dt>
            <dd className="font-mono-num mt-0.5 font-medium text-[var(--ink-primary)]">
              {formatTime12h(booking.startTime)} – {formatTime12h(booking.endTime)}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-[var(--ink-tertiary)]">Purpose</dt>
            <dd className="mt-0.5 break-words text-[var(--ink-primary)]">{booking.purpose}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-tertiary)]">Order ID</dt>
            <dd className="font-mono-num mt-0.5 break-all text-xs text-[var(--ink-secondary)]">
              {orderData.order?.id}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--ink-tertiary)]">Deadline</dt>
            <dd className="font-mono-num mt-0.5 text-xs text-[var(--ink-secondary)]">
              {formatDateTime(booking.paymentDeadline)}
            </dd>
          </div>
        </dl>

        <Button
          variant="primary"
          size="lg"
          className="w-full rounded-xl"
          loading={paying || verifying}
          disabled={isExpired}
          onClick={handlePayNow}
        >
          <CreditCard className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          {verifying
            ? 'Verifying payment signature...'
            : `Pay ${formatCurrency(booking.totalPrice)} via Razorpay`}
        </Button>

        {isExpired && (
          <div
            role="status"
            className="space-y-2 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-center text-xs font-medium text-[var(--status-cancelled-ink)]"
          >
            <p>
              This 12-hour payment hold has expired. Please submit a new booking request if you still need this auditorium.
            </p>
            <Link
              to="/student/auditoriums"
              className="inline-block font-semibold underline hover:opacity-80"
            >
              Browse auditoriums
            </Link>
          </div>
        )}

        <p className="flex items-center justify-center gap-1.5 text-xs text-[var(--ink-tertiary)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--status-confirmed-ink)]" strokeWidth={1.75} aria-hidden="true" />
          Verified server-side with HMAC-SHA256 signature validation and idempotency keys.
        </p>
      </div>
    </div>
  );
}
