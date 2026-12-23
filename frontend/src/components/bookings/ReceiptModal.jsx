import { useEffect, useState } from 'react';
import { Download, Printer, CheckCircle2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import BrandMark from '../ui/BrandMark';
import { ErrorState, LoadingScreen } from '../ui/Feedback';
import { paymentApi } from '../../api/endpoints';
import {
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime12h,
} from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

function calculateHours(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? Math.round((diff / 60) * 100) / 100 : 0;
}

export default function ReceiptModal({ bookingId, open, onClose }) {
  const toast = useToast();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !bookingId) return;
    let active = true;

    async function load() {
      setLoading(true);
      setError('');
      setReceipt(null);
      try {
        const res = await paymentApi.getReceipt(bookingId);
        if (active) setReceipt(res?.receipt || null);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Receipt could not be loaded.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [open, bookingId]);

  const handleDownloadPdf = async () => {
    if (!bookingId) return;
    setDownloading(true);
    try {
      const response = await paymentApi.downloadReceiptPdf(bookingId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `receipt_${receipt?.receiptNumber || bookingId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Official PDF receipt downloaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to download PDF receipt.'));
    } finally {
      setDownloading(false);
    }
  };

  const hours = receipt?.booking?.startTime && receipt?.booking?.endTime
    ? calculateHours(receipt.booking.startTime, receipt.booking.endTime)
    : 0;
  const hourlyRate = hours > 0 && receipt?.amount ? Math.round(Number(receipt.amount) / hours) : null;
  const shortRef = receipt?.receiptNumber || (bookingId ? `#${String(bookingId).slice(-6).toUpperCase()}` : '');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Official Booking Receipt"
      description={shortRef ? `Voucher ${shortRef}` : 'Verified payment confirmation'}
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="secondary" className="rounded-xl" onClick={onClose}>
            Close
          </Button>
          {receipt && (
            <>
              <Button
                variant="subtle"
                className="no-print rounded-xl"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Print
              </Button>
              <Button
                variant="primary"
                className="rounded-xl"
                loading={downloading}
                onClick={handleDownloadPdf}
              >
                <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Download PDF
              </Button>
            </>
          )}
        </>
      }
    >
      {loading ? (
        <LoadingScreen label="Loading receipt details..." />
      ) : error ? (
        <ErrorState title="Receipt unavailable" message={error} />
      ) : receipt ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-sm">
          {/* Indigo Top Accent Bar */}
          <div className="h-1.5 w-full bg-[#4F46E5]" aria-hidden="true" />

          <div className="space-y-5 p-5 sm:p-6">
            {/* Header: Brand Logo + Confirmed Pill + Ref */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="[&_span]:!text-slate-900">
                  <BrandMark />
                </div>
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  Campus Facilities Management · Official Receipt Voucher
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  Confirmed
                </span>
                <p className="mt-1.5 font-mono text-xs font-semibold text-slate-700">
                  {receipt.receiptNumber || shortRef}
                </p>
              </div>
            </div>

            {/* Structured 2-Column Event Details Grid */}
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#F8F9FC] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Venue
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {receipt.auditorium?.name || 'Campus Auditorium'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Event Date
                </dt>
                <dd className="font-mono-num mt-0.5 font-semibold text-slate-900">
                  {formatDate(receipt.booking?.date)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Time Window
                </dt>
                <dd className="font-mono-num mt-0.5 font-semibold text-slate-900">
                  {formatTime12h(receipt.booking?.startTime)} – {formatTime12h(receipt.booking?.endTime)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Payment Date
                </dt>
                <dd className="font-mono-num mt-0.5 text-xs font-semibold text-slate-800">
                  {formatDateTime(receipt.paidAt)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Booked By
                </dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{receipt.user?.name || '—'}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Email
                </dt>
                <dd className="mt-0.5 break-all text-xs font-medium text-slate-700">
                  {receipt.user?.email || '—'}
                </dd>
              </div>
            </dl>

            {/* Purpose & Transaction Reference */}
            <div className="space-y-2 text-xs text-slate-600">
              {receipt.booking?.purpose && (
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:gap-4">
                  <span className="font-medium text-slate-500">Purpose</span>
                  <span className="break-words text-left font-medium text-slate-800 sm:max-w-[68%] sm:text-right">
                    {receipt.booking.purpose}
                  </span>
                </div>
              )}
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:gap-4">
                <span className="font-medium text-slate-500">Payment Ref</span>
                <span className="break-all font-mono font-medium text-slate-800 sm:text-right">
                  {receipt.paymentId || '—'}
                </span>
              </div>
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:gap-4">
                <span className="font-medium text-slate-500">Order ID</span>
                <span className="break-all font-mono text-slate-700 sm:text-right">
                  {receipt.orderId || '—'}
                </span>
              </div>
            </div>

            {/* Itemized Amount Summary */}
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-2.5 text-xs text-slate-600">
                <span>
                  Venue reservation
                  {hourlyRate && hours > 0
                    ? ` (${formatCurrency(hourlyRate, receipt.currency)}/hr × ${hours} hr${hours === 1 ? '' : 's'})`
                    : ''}
                </span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {formatCurrency(receipt.amount, receipt.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 bg-[#EEF2FF] px-4 py-3">
                <span className="text-sm font-bold text-slate-900">Total Paid</span>
                <span className="font-mono-num text-lg font-bold text-[#4F46E5]">
                  {formatCurrency(receipt.amount, receipt.currency)}
                </span>
              </div>
            </div>

            {/* Minimal Campus Policy Footer */}
            <p className="border-t border-slate-100 pt-3 text-center text-[11px] leading-relaxed text-slate-500">
              All schedules displayed in IST (Asia/Kolkata). Computer-generated verified voucher — no physical signature required. Subject to campus facilities policy.
            </p>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
