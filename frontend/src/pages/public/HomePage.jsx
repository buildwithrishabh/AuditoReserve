import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig, useInView, useReducedMotion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  CalendarDays,
  ArrowRight,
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

const EASE_OUT = [0.16, 1, 0.3, 1];

const heroItemVariants = (delay = 0, shouldReduceMotion = false) => ({
  hidden: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay, ease: EASE_OUT },
  },
});

const sectionReveal = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_OUT },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: EASE_OUT },
  },
};

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const stepsRef = useRef(null);
  const stepsInView = useInView(stepsRef, { once: true, amount: 0.25 });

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

  const featuredVenues = venues.slice(0, 6);
  const workspacePath = isAdmin ? '/admin/dashboard' : '/student/dashboard';

  // Keep single or pair venue layouts intentional & balanced while scaling smoothly to 3 columns
  const featuredGridClass =
    featuredVenues.length === 1
      ? 'mx-auto grid max-w-lg grid-cols-1 gap-6'
      : featuredVenues.length === 2
      ? 'mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2'
      : 'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3';

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-[var(--surface-canvas)]">
        {/* 1. Centered Hero Section — Calm, solid ink, single primary action */}
        <section className="py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center">
              <motion.h1
                variants={heroItemVariants(0, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="text-balance text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[var(--ink-primary)] sm:text-5xl lg:text-[3.5rem]"
              >
                Book campus auditoriums without the back-and-forth.
              </motion.h1>

              <motion.p
                variants={heroItemVariants(0.08, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg"
              >
                Compare seating, hourly rates, and open dates across campus halls. Submit a request for admin approval and download your verified PDF receipt.
              </motion.p>

              <motion.div
                variants={heroItemVariants(0.14, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
              >
                <Link to="/auditoriums" className="w-full sm:w-auto">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="h-12 w-full rounded-xl px-6 text-sm font-semibold sm:w-auto"
                  >
                    Browse auditoriums
                  </Button>
                </Link>
                {isAuthenticated ? (
                  <Link
                    to={workspacePath}
                    className="group inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] sm:w-auto"
                  >
                    <span>Open dashboard</span>
                    <ArrowRight
                      className="h-4 w-4 text-[var(--accent-primary-text)] transition-transform duration-200 group-hover:translate-x-1"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <a
                    href="#how-it-works"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="group inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] sm:w-auto"
                  >
                    <span>See how it works</span>
                    <ArrowRight
                      className="h-4 w-4 text-[var(--accent-primary-text)] transition-transform duration-200 group-hover:translate-x-1"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </a>
                )}
              </motion.div>
            </div>

            {/* Elevated Floating Slot Checker Bar — Single Primary Action */}
            <motion.form
              onSubmit={handleFindSlots}
              variants={heroItemVariants(0.2, prefersReducedMotion)}
              initial="hidden"
              animate="visible"
              className="mx-auto mt-10 max-w-4xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-[var(--shadow-md)] transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--accent-primary-border)] sm:p-3"
            >
              <div className="grid grid-cols-1 gap-2 md:grid-cols-12 md:items-center">
                <div className="min-h-14 rounded-xl px-2 py-1 transition-colors duration-150 hover:bg-[var(--surface-subtle)]/70 focus-within:bg-[var(--surface-subtle)]/70 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-5 md:rounded-r-none md:border-r md:border-[var(--border-subtle)] md:pr-3">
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

                <div className="flex min-h-14 items-center gap-2.5 rounded-xl px-3.5 py-2 transition-colors duration-150 hover:bg-[var(--surface-subtle)]/70 focus-within:bg-[var(--surface-subtle)]/70 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-4">
                  <Calendar className="h-4 w-4 shrink-0 text-[var(--accent-primary-text)]" strokeWidth={1.75} aria-hidden="true" />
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
                    className="h-12 w-full rounded-xl px-5"
                  >
                    Check Availability
                  </Button>
                </div>
              </div>
            </motion.form>
          </div>
        </section>

        {/* 2. Policy Facts Strip — Clean Hairline Dividers (No Fake Hover Lift) */}
        <motion.section
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="border-y border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-subtle)]">
              {BOOKING_FACTS.map((item, idx) => (
                <div
                  key={item.title}
                  className={idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'}
                >
                  <p className="font-mono-num text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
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
          </div>
        </motion.section>

        {/* 3. Featured Auditoriums */}
        <motion.section
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                Featured auditoriums
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Transparent hourly rates, seating capacity, and live availability.
              </p>
            </div>
            <Link
              to="/auditoriums"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary-text)] transition-colors hover:opacity-80"
            >
              <span>View all halls</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="mt-10">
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
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                className={featuredGridClass}
              >
                {featuredVenues.map((venue) => (
                  <motion.div key={venue._id} variants={cardItem} className="h-full">
                    <VenueCard venue={venue} />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </motion.section>

        {/* 4. How Booking Works — Solid Progress Line & Static Step Containers */}
        <section
          id="how-it-works"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
        >
          <div
            ref={stepsRef}
            className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
          >
            <motion.div
              variants={sectionReveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="max-w-2xl"
            >
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                How booking works
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Four clear steps from checking an open date to downloading your verified voucher.
              </p>
            </motion.div>

            <div className="relative mt-10 lg:mt-12">
              {/* Desktop horizontal connector track + animated solid progress line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-10 right-10 top-6 hidden h-px bg-[var(--border-subtle)] lg:block"
              >
                <motion.div
                  initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                  animate={stepsInView ? { scaleX: 1 } : {}}
                  transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.1 }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-[var(--accent-primary)]"
                />
              </div>

              {/* Mobile vertical connector track + animated solid progress line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-10 left-[23px] top-6 w-px bg-[var(--border-subtle)] lg:hidden"
              >
                <motion.div
                  initial={{ scaleY: prefersReducedMotion ? 1 : 0 }}
                  animate={stepsInView ? { scaleY: 1 } : {}}
                  transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.1 }}
                  style={{ transformOrigin: '50% 0%' }}
                  className="h-full w-full bg-[var(--accent-primary)]"
                />
              </div>

              <motion.ol
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className="grid grid-cols-1 gap-5 lg:grid-cols-4 lg:gap-6"
              >
                {HOW_IT_WORKS_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.li
                      key={item.step}
                      variants={cardItem}
                      className="relative flex items-start gap-4 lg:flex-col lg:gap-5"
                    >
                      <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--surface-canvas)] text-[var(--accent-primary-text)]">
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </div>

                      <div className="w-full flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                        <span className="font-mono-num inline-flex rounded-full bg-[var(--accent-primary-subtle)] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[var(--accent-primary-text)]">
                          STEP {item.step}
                        </span>
                        <h3 className="mt-3 text-base font-bold text-[var(--ink-primary)]">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {item.description}
                        </p>
                      </div>
                    </motion.li>
                  );
                })}
              </motion.ol>
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
