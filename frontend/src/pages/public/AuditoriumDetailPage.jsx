import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { auditoriumApi, bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  estimatePrice,
  extractErrorMessage,
  formatCurrency,
  formatDuration,
  formatTime12h,
  slotsOverlap,
  toDateKey,
} from '../../utils/formatters';
import { TIME_OPTIONS } from '../../utils/constants';
import VenueImage from '../../components/ui/VenueImage';
import AvailabilityCalendar from '../../components/venues/AvailabilityCalendar';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { ErrorState, LoadingScreen } from '../../components/ui/Feedback';

export default function AuditoriumDetailPage({ inWorkspace = false }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isStudent } = useAuth();
  const toast = useToast();

  const [venue, setVenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const [selectedDate, setSelectedDate] = useState(() => {
    const paramDate = searchParams.get('date');
    if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)) {
      return paramDate;
    }
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toDateKey(tomorrow);
  });
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [purpose, setPurpose] = useState('');
  const [monthBookings, setMonthBookings] = useState([]);
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchVenue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getById(id);
      setVenue(res?.auditorium || null);
      setActiveImageIdx(0);
    } catch (err) {
      setError(extractErrorMessage(err, 'Auditorium details could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVenue();
  }, [fetchVenue]);

  const conflictingSlot = useMemo(() => {
    if (!selectedDate || !startTime || !endTime || startTime >= endTime) return null;
    return (
      monthBookings.find(
        (b) =>
          toDateKey(b.bookingDate) === selectedDate &&
          slotsOverlap(startTime, endTime, b.startTime, b.endTime)
      ) || null
    );
  }, [monthBookings, selectedDate, startTime, endTime]);

  const estimatedTotal = useMemo(
    () => estimatePrice(startTime, endTime, venue?.basePrice),
    [startTime, endTime, venue?.basePrice]
  );

  const durationLabel = useMemo(
    () => formatDuration(startTime, endTime),
    [startTime, endTime]
  );

  const backTo = inWorkspace ? '/student/auditoriums' : '/auditoriums';

  const validate = () => {
    const errs = {};
    const todayKey = toDateKey(new Date());
    if (!selectedDate) errs.bookingDate = 'Select an event date.';
    else if (selectedDate < todayKey) errs.bookingDate = 'Booking date must be today or in the future.';
    if (!startTime) errs.startTime = 'Select a start time.';
    if (!endTime) errs.endTime = 'Select an end time.';
    if (startTime && endTime && startTime >= endTime) {
      errs.endTime = 'End time must be after start time.';
    }
    if (!purpose.trim()) errs.purpose = 'Briefly describe the event purpose.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await bookingApi.create({
        auditoriumId: venue._id,
        bookingDate: selectedDate,
        startTime,
        endTime,
        purpose: purpose.trim(),
      });
      toast.success(
        'Your booking request has been submitted for administrative review.',
        'Request submitted'
      );
      setPurpose('');
      setCalendarRefreshKey((k) => k + 1);
      navigate('/student/my-bookings');
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not submit your booking request.');
      setSubmitError(msg);
      toast.error(msg, 'Submission failed');
      setCalendarRefreshKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const wrapperClass = inWorkspace
    ? 'space-y-6'
    : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6';

  if (loading) {
    return (
      <div className={wrapperClass}>
        <LoadingScreen label="Loading venue details..." />
      </div>
    );
  }

  if (error || !venue) {
    return (
      <div className={wrapperClass}>
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to auditoriums
        </Link>
        <ErrorState
          title="Auditorium unavailable"
          message={error || 'The requested venue could not be found.'}
          onRetry={fetchVenue}
        />
      </div>
    );
  }

  const images = Array.isArray(venue.images) ? venue.images : [];
  const amenities = Array.isArray(venue.amenities) ? venue.amenities.filter(Boolean) : [];
  const activeImage = images[activeImageIdx] || null;

  return (
    <div className={wrapperClass}>
      {/* Breadcrumb & Admin Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to auditoriums
        </Link>
        <div className="flex items-center gap-2">
          <a
            href="#booking-panel"
            className="inline-flex h-8 items-center rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] lg:hidden"
          >
            Request booking
          </a>
          {isAdmin && (
            <Link to={`/admin/auditoriums/${venue._id}/edit`}>
              <Button variant="secondary" size="sm">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit venue
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Gallery, Overview, Calendar */}
        <div className="space-y-8 lg:col-span-7">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
              <VenueImage src={activeImage} alt={venue.name} aspect="aspect-[16/10]" />
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${venue.name}`}
                    className={`overflow-hidden rounded-md border-2 transition-opacity ${
                      idx === activeImageIdx
                        ? 'border-[var(--accent-primary)] opacity-100'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <VenueImage src={img} alt={`${venue.name} thumbnail ${idx + 1}`} aspect="aspect-[4/3]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Venue Details */}
          <div className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                {venue.name}
              </h1>
              <p className="font-mono-num text-xl font-semibold text-[var(--accent-primary)]">
                {formatCurrency(venue.basePrice)}
                <span className="font-sans-ui text-sm font-normal text-[var(--ink-tertiary)]"> / hour</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Users className="h-4 w-4 text-[var(--ink-tertiary)]" aria-hidden="true" />
                <span className="font-mono-num">{Number(venue.capacity || 0).toLocaleString('en-IN')}</span> seat capacity
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[var(--status-confirmed-ink)]" aria-hidden="true" />
                Admin-reviewed bookings
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {venue.description}
            </p>

            {amenities.length > 0 && (
              <div className="pt-2">
                <h2 className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Installed amenities
                </h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Availability Calendar */}
          <div className="space-y-3">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Availability calendar
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              Select a date to inspect currently approved or confirmed reservations before requesting a slot.
            </p>
            <AvailabilityCalendar
              auditoriumId={venue._id}
              selectedDate={selectedDate}
              onSelectDate={(dateKey) => setSelectedDate(dateKey)}
              onBookingsLoaded={setMonthBookings}
              refreshKey={calendarRefreshKey}
            />
          </div>
        </div>

        {/* Right: Sticky Booking Panel */}
        <aside id="booking-panel" className="scroll-mt-20 lg:col-span-5">
          <div className="sticky top-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-sm)]">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Request this venue
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Submissions start as pending review. Slots are locked only after admin approval and payment.
            </p>

            {!isAuthenticated ? (
              <div className="mt-6 space-y-4 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Sign in with your verified university account to submit a reservation request for <strong className="text-[var(--ink-primary)]">{venue.name}</strong>.
                </p>
                <div className="flex flex-col gap-2.5">
                  <Link to="/login" state={{ from: { pathname: `/auditoriums/${venue._id}` } }}>
                    <Button variant="primary" className="w-full">
                      Sign in to request booking
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button variant="secondary" className="w-full">
                      Create student account
                    </Button>
                  </Link>
                </div>
              </div>
            ) : isAdmin ? (
              <div className="mt-6 space-y-4 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                <p className="text-sm text-[var(--ink-secondary)]">
                  You are signed in as an <strong className="text-[var(--ink-primary)]">administrator</strong>. Booking requests can only be submitted by student accounts.
                </p>
                <div className="flex flex-col gap-2">
                  <Link to="/admin/bookings">
                    <Button variant="primary" className="w-full">
                      Review booking queue
                    </Button>
                  </Link>
                  <Link to={`/admin/auditoriums/${venue._id}/edit`}>
                    <Button variant="secondary" className="w-full">
                      Edit venue settings
                    </Button>
                  </Link>
                </div>
              </div>
            ) : isStudent ? (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                )}

                <Input
                  type="date"
                  label="Event date"
                  required
                  min={toDateKey(new Date())}
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, bookingDate: undefined }));
                  }}
                  error={fieldErrors.bookingDate}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Select
                    label="Start time"
                    required
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, startTime: undefined, endTime: undefined }));
                    }}
                    error={fieldErrors.startTime}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {formatTime12h(t)}
                      </option>
                    ))}
                  </Select>

                  <Select
                    label="End time"
                    required
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, endTime: undefined }));
                    }}
                    error={fieldErrors.endTime}
                  >
                    {TIME_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {formatTime12h(t)}
                      </option>
                    ))}
                  </Select>
                </div>

                {conflictingSlot && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--status-approved-ink)]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Potential overlap detected with an existing reservation ({formatTime12h(conflictingSlot.startTime)} – {formatTime12h(conflictingSlot.endTime)}). Choose another time window.
                    </span>
                  </div>
                )}

                <Textarea
                  label="Event purpose"
                  required
                  rows={3}
                  placeholder="e.g., Annual Robotics Symposium keynote and panel discussion"
                  value={purpose}
                  onChange={(e) => {
                    setPurpose(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, purpose: undefined }));
                  }}
                  error={fieldErrors.purpose}
                />

                {/* Transparent Price Summary */}
                <div className="space-y-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-sm">
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Duration</span>
                    <span className="font-mono-num font-medium text-[var(--ink-primary)]">{durationLabel}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Hourly rate</span>
                    <span className="font-mono-num">{formatCurrency(venue.basePrice)}</span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[var(--border-subtle)] pt-2">
                    <span className="font-semibold text-[var(--ink-primary)]">Estimated total</span>
                    <span className="font-mono-num text-lg font-bold text-[var(--accent-primary)]">
                      {formatCurrency(estimatedTotal)}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={submitting}
                  disabled={Boolean(conflictingSlot)}
                >
                  Submit booking request
                </Button>

                <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--ink-tertiary)]">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  No payment is charged now. If approved, you will have 12 hours to complete payment before the slot expires.
                </p>
              </form>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
