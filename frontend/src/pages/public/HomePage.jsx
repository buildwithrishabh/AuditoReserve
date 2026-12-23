import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  CalendarDays,
  ArrowRight,
  Building2,
  Send,
  CreditCard,
  FileDown,
} from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage, formatCurrency, toDateKey } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import CustomDropdown from '../../components/ui/CustomDropdown';
import VenueCard from '../../components/venues/VenueCard';
import VenueImage from '../../components/ui/VenueImage';
import { ErrorState, VenueCardSkeleton } from '../../components/ui/Feedback';

// Three concrete campus booking facts matching backend rules
const BOOKING_FACTS = [
  {
    metric: '12 hrs',
    title: 'Payment hold window',
    description:
      'Approved slots are held for 12 hours while you complete online payment securely.',
  },
  {
    metric: '3 max',
    title: 'Pending requests',
    description:
      'Each student account can hold up to 3 pending requests simultaneously.',
  },
  {
    metric: '0 overlaps',
    title: 'Automatic conflict locking',
    description:
      'Server-side overlap checks prevent double bookings and auto-decline conflicting requests.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Pick a venue & slot',
    description: 'Check real-time availability on the hall’s calendar.',
    icon: CalendarDays,
  },
  {
    step: '02',
    title: 'Submit request',
    description: 'Share event details and purpose for admin review.',
    icon: Send,
  },
  {
    step: '03',
    title: 'Pay within 12 hrs',
    description: 'Confirm your approved slot via secure online payment.',
    icon: CreditCard,
  },
  {
    step: '04',
    title: 'Get PDF receipt',
    description: 'Download your verified booking voucher instantly.',
    icon: FileDown,
  },
];

const sectionReveal = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
  },
};

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return toDateKey(tomorrow);
  });

  const loadVenues = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditoriumApi.getAll();
      const list = res?.auditoriums || [];
      setVenues(list);
      if (list.length > 0 && !selectedVenueId) {
        setSelectedVenueId(list[0]._id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load campus auditoriums right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const venueOptions = useMemo(
    () =>
      venues.map((v) => ({
        value: v._id,
        label: v.name,
        description: `${Number(v.capacity || 0).toLocaleString('en-IN')} seats`,
        meta: `${formatCurrency(v.basePrice)}/hr`,
        thumbnail: Array.isArray(v.images) ? v.images[0] : null,
      })),
    [venues]
  );

  const handleFindSlots = (e) => {
    e.preventDefault();
    if (selectedVenueId) {
      const params = selectedDate ? `?date=${encodeURIComponent(selectedDate)}` : '';
      navigate(`/auditoriums/${selectedVenueId}${params}`);
      return;
    }
    navigate('/auditoriums');
  };

  const leadVenue = venues.find((v) => Array.isArray(v.images) && v.images[0]) || venues[0] || null;
  const featuredVenues = venues.slice(0, 6);
  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  return (
    <div className="bg-[var(--surface-canvas)]">
      {/* 1. Clean Hero Section (No decorative dot grids or blur blobs) */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] pb-12 pt-10 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy — Solid High-Contrast Headline */}
            <div className="lg:col-span-6">
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="text-4xl font-bold leading-[1.06] tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.5rem]"
              >
                Book campus auditoriums without the back-and-forth.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 max-w-lg text-base leading-relaxed text-[var(--ink-secondary)]"
              >
                Check live calendars, compare capacity and hourly rates, request event slots, and download verified PDF receipts in one calm platform.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
              >
                <Link to="/auditoriums" className="w-full sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full rounded-xl px-6 shadow-[var(--shadow-xs)] sm:w-auto"
                  >
                    Browse auditoriums
                  </Button>
                </Link>
                {isAuthenticated ? (
                  <Link
                    to={workspacePath}
                    className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] sm:w-auto sm:justify-start"
                  >
                    Open dashboard
                    <ArrowRight className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href="#how-it-works"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] sm:w-auto sm:justify-start"
                  >
                    See how it works
                    <ArrowRight className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                )}
              </motion.div>
            </div>

            {/* Right Venue Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="relative lg:col-span-6"
            >
              {loading ? (
                <div className="skeleton-pulse aspect-[16/11] w-full rounded-2xl" />
              ) : leadVenue ? (
                <Link
                  to={`/auditoriums/${leadVenue._id}`}
                  className="group relative block overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] shadow-[var(--shadow-md)] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <VenueImage
                    src={Array.isArray(leadVenue.images) ? leadVenue.images[0] : null}
                    alt={leadVenue.name}
                    aspect="aspect-[16/11]"
                    priority
                    className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />

                  <div className="absolute right-4 top-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)]/95 px-3.5 py-2 text-right shadow-[var(--shadow-xs)]">
                    <p className="font-mono-num text-sm font-bold text-[var(--accent-primary)]">
                      {formatCurrency(leadVenue.basePrice)}/hr
                    </p>
                    <p className="font-mono-num text-xs font-medium text-[var(--ink-secondary)]">
                      {Number(leadVenue.capacity || 0).toLocaleString('en-IN')} seats
                    </p>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 text-white">
                    <p className="text-lg font-bold tracking-tight sm:text-xl">{leadVenue.name}</p>
                    <p className="mt-0.5 text-xs font-medium text-white/85">
                      Inspect live availability & reserve
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[16/11] w-full flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-8 text-center">
                  <Building2 className="h-10 w-10 text-[var(--ink-tertiary)]" strokeWidth={1.75} aria-hidden="true" />
                  <p className="mt-3 text-base font-semibold text-[var(--ink-primary)]">
                    Campus venue showcase
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[var(--ink-secondary)]">
                    Auditorium photographs uploaded by administrators appear here automatically.
                  </p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Simplified Search Bar: Auditorium + Event Date + Check Availability CTA */}
          <form
            onSubmit={handleFindSlots}
            className="mx-auto mt-10 max-w-4xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 shadow-[var(--shadow-sm)]"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-center md:gap-2">
              <div className="rounded-xl px-2 py-1 transition-colors hover:bg-[var(--surface-subtle)]/60 md:col-span-5 md:border-r md:border-[var(--border-subtle)]">
                <CustomDropdown
                  compact
                  label="Auditorium"
                  icon={MapPin}
                  value={selectedVenueId}
                  options={venueOptions}
                  onChange={setSelectedVenueId}
                  placeholder={loading ? 'Loading halls…' : 'Select auditorium'}
                  disabled={loading || venues.length === 0}
                />
              </div>

              <div className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 transition-colors hover:bg-[var(--surface-subtle)]/60 md:col-span-4">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <label htmlFor="dock-date" className="block text-xs font-semibold text-[var(--ink-tertiary)]">
                    Event date
                  </label>
                  <input
                    id="dock-date"
                    type="date"
                    min={toDateKey(new Date())}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="font-mono-num mt-0.5 w-full bg-transparent text-sm font-semibold text-[var(--ink-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-3 md:pl-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full rounded-xl px-5"
                >
                  Check Availability
                </Button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Three Concrete Campus Booking Facts (Editorial Strip, No Icon Squares) */}
      <motion.section
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-subtle)]">
          {BOOKING_FACTS.map((item, idx) => (
            <div
              key={item.metric}
              className={idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'}
            >
              <p className="font-mono-num text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                {item.metric}
              </p>
              <h2 className="mt-1.5 text-sm font-bold text-[var(--ink-primary)]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </motion.section>

      {/* 3. Featured Auditoriums */}
      <motion.section
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto max-w-7xl border-t border-[var(--border-subtle)] px-4 py-14 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Featured auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Transparent hourly rates, seating capacity, and live availability.
            </p>
          </div>
          <Link
            to="/auditoriums"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            View all halls
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <VenueCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <ErrorState title="Could not load auditoriums" message={error} onRetry={loadVenues} />
          ) : featuredVenues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No auditoriums have been added yet
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sign in as an administrator to publish campus venues.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredVenues.map((venue) => (
                <VenueCard key={venue._id} venue={venue} />
              ))}
            </div>
          )}
        </div>
      </motion.section>

      {/* 4. How It Works — Individual Connector Segments (No Overshoot on Desktop or Mobile) */}
      <motion.section
        id="how-it-works"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
      >
        <div className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              How booking works
            </h2>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Four clear steps from checking an open date to downloading your verified voucher.
            </p>
          </div>

          <ol className="mt-10 grid grid-cols-1 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item, idx) => {
              const Icon = item.icon;
              const isLast = idx === HOW_IT_WORKS_STEPS.length - 1;
              return (
                <li
                  key={item.step}
                  className={`relative flex items-start gap-4 lg:flex-col lg:gap-4 ${
                    !isLast ? 'pb-8 lg:pb-0 lg:pr-6' : ''
                  }`}
                >
                  {/* Vertical connector segment (mobile/tablet only, stops exactly at next node) */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-6 top-12 w-px border-l border-dashed border-[var(--border-strong)] lg:hidden"
                    />
                  )}

                  {/* Node + horizontal connector segment (desktop only, stops exactly at next node) */}
                  <div className="relative flex items-center lg:w-full">
                    <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)] text-[var(--accent-primary)]">
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none hidden h-px flex-1 border-t border-dashed border-[var(--border-strong)] lg:block lg:ml-3 lg:-mr-6"
                      />
                    )}
                  </div>

                  <div className="min-w-0 pt-0.5 lg:pt-0">
                    <span className="font-mono-num text-xs font-bold tracking-wide text-[var(--accent-primary)]">
                      STEP {item.step}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-[var(--ink-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-1 max-w-xs text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {item.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </motion.section>
    </div>
  );
}
