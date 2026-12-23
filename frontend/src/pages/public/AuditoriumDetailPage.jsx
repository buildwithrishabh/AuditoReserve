import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  AlertTriangle,
  Pencil,
  ShieldCheck,
  Clock,
  FileCheck2,
  Images,
} from 'lucide-react';
import { auditoriumApi, bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  estimatePrice,
  extractErrorMessage,
  formatCurrency,
  formatDate,
  formatDuration,
  formatTime12h,
  slotsOverlap,
  toDateKey,
} from '../../utils/formatters';
import { TIME_OPTIONS } from '../../utils/constants';
import { getAmenityIcon } from '../../utils/amenityIcons';
import VenueImage from '../../components/ui/VenueImage';
import AvailabilityCalendar from '../../components/venues/AvailabilityCalendar';
import CustomDropdown from '../../components/ui/CustomDropdown';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { ErrorState, LoadingScreen } from '../../components/ui/Feedback';

const TIME_DROPDOWN_OPTIONS = TIME_OPTIONS.map((t) => ({
  value: t,
  label: formatTime12h(t),
}));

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
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
      {/* Breadcrumb & Mobile Jump CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to auditoriums
        </Link>
        <div className="flex items-center gap-2">
          <a
            href="#booking-panel"
            className="inline-flex h-9 items-center rounded-xl bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-primary-hover)] lg:hidden"
          >
            Request booking
          </a>
          {isAdmin && (
            <Link to={`/admin/auditoriums/${venue._id}/edit`}>
              <Button variant="secondary" size="sm" className="rounded-xl">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit venue
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Gallery, Overview, Amenities, Calendar */}
        <div className="space-y-8 lg:col-span-7">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-sm)]">
              <VenueImage
                src={activeImage}
                alt={venue.name}
                aspect="aspect-[16/10]"
                className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
              {images.length > 0 && (
                <span className="font-mono-num absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                  <Images className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeImageIdx + 1} / {images.length} photo{images.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${venue.name}`}
                    className={`overflow-hidden rounded-xl border-2 transition-all ${
                      idx === activeImageIdx
                        ? 'border-[var(--accent-primary)] opacity-100 ring-2 ring-[var(--accent-primary)]/20'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <VenueImage src={img} alt={`${venue.name} thumbnail ${idx + 1}`} aspect="aspect-[4/3]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Venue Title, Pricing & Quick Stats */}
          <div className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                  {venue.name}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-3 py-1">
                    <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                    <span className="font-mono-num">{Number(venue.capacity || 0).toLocaleString('en-IN')}</span> seats
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-confirmed-bg)] px-3 py-1 text-[var(--status-confirmed-ink)]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Admin-reviewed
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-secondary-subtle)] px-3 py-1 text-[var(--accent-secondary)]">
                    <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Instant PDF receipt
                  </span>
                </div>
              </div>

              <div className="shrink-0 rounded-xl border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] px-4 py-2.5 text-right">
                <p className="font-mono-num text-xl font-bold text-[var(--accent-primary)]">
                  {formatCurrency(venue.basePrice)}
                </p>
                <p className="text-[11px] font-semibold text-[var(--ink-secondary)]">per hour</p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {venue.description}
            </p>

            {/* Icon-Backed Amenities Grid */}
            {amenities.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-5">
                <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                  Installed amenities
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {amenities.map((amenity) => {
                    const Icon = getAmenityIcon(amenity);
                    return (
                      <div
                        key={amenity}
                        className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2.5"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 truncate text-xs font-semibold text-[var(--ink-primary)]">
                          {amenity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Availability Calendar */}
          <div className="space-y-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
                Availability calendar
              </h2>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Select a date to inspect currently approved or confirmed reservations before requesting.
              </p>
            </div>
            <AvailabilityCalendar
              auditoriumId={venue._id}
              selectedDate={selectedDate}
              onSelectDate={(dateKey) => setSelectedDate(dateKey)}
              onBookingsLoaded={setMonthBookings}
              refreshKey={calendarRefreshKey}
            />
          </div>
        </div>

        {/* Right: Sticky Booking Card with Accent Top Bar */}
        <aside id="booking-panel" className="scroll-mt-20 lg:col-span-5">
          <div className="sticky top-24 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-[var(--shadow-md)]">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#5143D9] via-[#6C5CE7] to-[#0F8A82]" aria-hidden="true" />
            <div className="p-6">
              <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
                Request this venue
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Submissions start as pending review. Slots are locked after admin approval and payment.
              </p>

              {/* Live summary chips */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2">
                  <p className="text-[11px] font-medium text-[var(--ink-tertiary)]">Selected date</p>
                  <p className="font-mono-num mt-0.5 truncate text-xs font-bold text-[var(--ink-primary)]">
                    {selectedDate ? formatDate(selectedDate) : 'Pick a date'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-2">
                  <p className="text-[11px] font-medium text-[var(--ink-tertiary)]">Est. total</p>
                  <p className="font-mono-num mt-0.5 truncate text-xs font-bold text-[var(--accent-primary)]">
                    {estimatedTotal > 0 ? formatCurrency(estimatedTotal) : `${formatCurrency(venue.basePrice)}/hr`}
                  </p>
                </div>
              </div>

              {!isAuthenticated ? (
                <div className="mt-5 space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    Sign in with your verified university account to submit a reservation request for{' '}
                    <strong className="font-semibold text-[var(--ink-primary)]">{venue.name}</strong>.
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <Link to="/login" state={{ from: { pathname: `/auditoriums/${venue._id}` } }}>
                      <Button variant="primary" size="lg" className="w-full rounded-xl">
                        Sign in to request booking
                      </Button>
                    </Link>
                    <Link to="/register">
                      <Button variant="secondary" size="lg" className="w-full rounded-xl">
                        Create student account
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : isAdmin ? (
                <div className="mt-5 space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                  <p className="text-sm text-[var(--ink-secondary)]">
                    You are signed in as an <strong className="font-semibold text-[var(--ink-primary)]">administrator</strong>. Booking requests can only be submitted by student accounts.
                  </p>
                  <div className="flex flex-col gap-2">
                    <Link to="/admin/bookings">
                      <Button variant="primary" className="w-full rounded-xl">
                        Review booking queue
                      </Button>
                    </Link>
                    <Link to={`/admin/auditoriums/${venue._id}/edit`}>
                      <Button variant="secondary" className="w-full rounded-xl">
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
                      className="flex items-start gap-2.5 rounded-xl border border-[var(--status-cancelled-border)] bg-[var(--status-cancelled-bg)] px-3.5 py-3 text-sm text-[var(--status-cancelled-ink)]"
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
                    <div>
                      <CustomDropdown
                        label="Start time"
                        value={startTime}
                        options={TIME_DROPDOWN_OPTIONS}
                        onChange={(val) => {
                          setStartTime(val);
                          setFieldErrors((prev) => ({ ...prev, startTime: undefined, endTime: undefined }));
                        }}
                      />
                      {fieldErrors.startTime && (
                        <p className="mt-1 text-xs font-medium text-[var(--status-cancelled-ink)]">
                          {fieldErrors.startTime}
                        </p>
                      )}
                    </div>

                    <div>
                      <CustomDropdown
                        label="End time"
                        value={endTime}
                        options={TIME_DROPDOWN_OPTIONS}
                        onChange={(val) => {
                          setEndTime(val);
                          setFieldErrors((prev) => ({ ...prev, endTime: undefined }));
                        }}
                      />
                      {fieldErrors.endTime && (
                        <p className="mt-1 text-xs font-medium text-[var(--status-cancelled-ink)]">
                          {fieldErrors.endTime}
                        </p>
                      )}
                    </div>
                  </div>

                  {conflictingSlot && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[var(--status-approved-border)] bg-[var(--status-approved-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--status-approved-ink)]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Potential overlap with an existing reservation ({formatTime12h(conflictingSlot.startTime)} – {formatTime12h(conflictingSlot.endTime)}). Pick another slot.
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

                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-sm">
                    <div className="flex justify-between text-[var(--ink-secondary)]">
                      <span>Duration</span>
                      <span className="font-mono-num font-semibold text-[var(--ink-primary)]">{durationLabel}</span>
                    </div>
                    <div className="flex justify-between text-[var(--ink-secondary)]">
                      <span>Hourly rate</span>
                      <span className="font-mono-num font-medium">{formatCurrency(venue.basePrice)}</span>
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
                    className="w-full rounded-xl"
                    loading={submitting}
                    disabled={Boolean(conflictingSlot)}
                  >
                    Submit booking request
                  </Button>

                  <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--ink-tertiary)]">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    No payment is charged now. If approved, you will have 12 hours to pay before the slot expires.
                  </p>
                </form>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
