import { useEffect, useState } from 'react';
import { Download, Printer, CheckCircle2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Official Booking Receipt"
      description={receipt?.receiptNumber ? `Voucher ${receipt.receiptNumber}` : 'Verified payment confirmation'}
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {receipt && (
            <>
              <Button variant="subtle" onClick={() => window.print()} className="no-print">
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print
              </Button>
              <Button variant="primary" loading={downloading} onClick={handleDownloadPdf}>
                <Download className="h-4 w-4" aria-hidden="true" />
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
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[var(--status-confirmed-border)] bg-[var(--status-confirmed-bg)] px-4 py-3">
            <div className="flex items-center gap-2 text-[var(--status-confirmed-ink)]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-semibold">Payment Verified & Confirmed</span>
            </div>
            <span className="font-mono-num text-xs font-medium text-[var(--status-confirmed-ink)]">
              {formatDateTime(receipt.paidAt)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[var(--ink-tertiary)]">
                Receipt number
              </p>
              <p className="font-mono-num mt-0.5 font-medium text-[var(--ink-primary)]">
                {receipt.receiptNumber}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--ink-tertiary)]">
                Payment reference
              </p>
              <p className="font-mono-num mt-0.5 break-all font-medium text-[var(--ink-primary)]">
                {receipt.paymentId}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--ink-tertiary)]">
                Billed to
              </p>
              <p className="mt-0.5 font-medium text-[var(--ink-primary)]">{receipt.user?.name}</p>
              <p className="text-xs text-[var(--ink-secondary)]">{receipt.user?.email}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--ink-tertiary)]">
                Order ID
              </p>
              <p className="font-mono-num mt-0.5 break-all text-xs text-[var(--ink-secondary)]">
                {receipt.orderId}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-secondary)]">Venue</span>
              <span className="text-right font-medium text-[var(--ink-primary)]">
                {receipt.auditorium?.name}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-secondary)]">Event Date</span>
              <span className="font-mono-num text-right font-medium text-[var(--ink-primary)]">
                {formatDate(receipt.booking?.date)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-secondary)]">Reserved Slot</span>
              <span className="font-mono-num text-right font-medium text-[var(--ink-primary)]">
                {formatTime12h(receipt.booking?.startTime)} – {formatTime12h(receipt.booking?.endTime)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[var(--ink-secondary)]">Purpose</span>
              <span className="max-w-[65%] text-right text-[var(--ink-primary)]">
                {receipt.booking?.purpose}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-strong)] pt-4">
            <span className="text-sm font-semibold text-[var(--ink-primary)]">Total Paid</span>
            <span className="font-mono-num text-xl font-bold text-[var(--accent-primary)]">
              {formatCurrency(receipt.amount, receipt.currency)}
            </span>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
