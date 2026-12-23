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
    value: 12,
    suffix: ' hrs',
    title: 'Payment hold window',
    description:
      'Approved slots are held for 12 hours while you complete online payment securely.',
  },
  {
    value: 3,
    suffix: ' max',
    title: 'Pending requests',
    description:
      'Each student account can hold up to 3 pending requests simultaneously.',
  },
  {
    value: 0,
    suffix: ' overlaps',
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
  hidden: shouldReduceMotion
    ? { opacity: 1, y: 0 }
    : { opacity: 0, y: 18, filter: 'blur(6px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.55, delay, ease: EASE_OUT },
  },
});

const sectionReveal = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_OUT },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.09,
    },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_OUT },
  },
};

/** Lightweight GPU-friendly count-up stat rendered when scrolled into view */
function CountUpMetric({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    if (!inView || prefersReducedMotion || value === 0) {
      setDisplayValue(value);
      return;
    }

    let frameId;
    const duration = 700;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    setDisplayValue(0);
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, prefersReducedMotion, value]);

  return (
    <span ref={ref} className="font-mono-num">
      {displayValue}
      <span className="text-[var(--accent-primary)]">{suffix}</span>
    </span>
  );
}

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
        {/* 1. Centered High-Impact SaaS Hero Section with Ambient Mesh Background */}
        <section className="relative overflow-hidden border-b border-[var(--border-subtle)] py-20 sm:py-24 lg:py-28">
          {/* Ambient mesh gradient blobs (GPU-accelerated, subtle opacity for light & dark mode) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="bg-dot-grid hero-grid-mask absolute inset-0 opacity-70 dark:opacity-55" />
            <div className="animate-mesh-a absolute -top-28 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-indigo-500/[0.13] blur-[95px] dark:bg-indigo-500/[0.20]" />
            <div className="animate-mesh-b absolute right-[-6%] top-16 h-[320px] w-[380px] rounded-full bg-violet-500/[0.11] blur-[90px] dark:bg-violet-500/[0.18]" />
            <div className="animate-mesh-c absolute bottom-[-60px] left-[-4%] h-[280px] w-[360px] rounded-full bg-sky-400/[0.08] blur-[85px] dark:bg-indigo-400/[0.12]" />
            {/* Smooth bottom fade into canvas */}
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--surface-canvas)] to-transparent" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl text-center">
              {/* Animated Eyebrow Pill */}
              <motion.div
                variants={heroItemVariants(0, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary-border)] bg-[var(--surface-elevated)]/85 px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] shadow-[var(--shadow-xs)] backdrop-blur-md"
              >
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="animate-soft-ping absolute inline-flex h-full w-full rounded-full bg-indigo-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                </span>
                Live Campus Slot Checker
              </motion.div>

              {/* High-Impact Centered Headline */}
              <motion.h1
                variants={heroItemVariants(0.08, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mt-6 text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-6xl"
              >
                Book campus auditoriums{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-sky-400">
                  without the back-and-forth
                </span>
                .
              </motion.h1>

              {/* Concise Centered Subtitle */}
              <motion.p
                variants={heroItemVariants(0.16, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg"
              >
                Check live calendars, compare capacity and hourly rates, request event slots, and download verified PDF receipts in one calm platform.
              </motion.p>

              {/* Centered CTAs */}
              <motion.div
                variants={heroItemVariants(0.24, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
              >
                <Link to="/auditoriums" className="w-full sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    className="btn-sheen h-12 w-full rounded-xl px-7 text-sm font-semibold shadow-[0_8px_24px_rgba(79,70,229,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(79,70,229,0.36)] sm:w-auto"
                  >
                    Browse auditoriums
                  </Button>
                </Link>
                {isAuthenticated ? (
                  <Link
                    to={workspacePath}
                    className="group inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)]/80 sm:w-auto"
                  >
                    <span>Open dashboard</span>
                    <ArrowRight
                      className="h-4 w-4 text-[var(--accent-primary)] transition-transform duration-200 group-hover:translate-x-1"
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
                    className="group inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-elevated)]/80 sm:w-auto"
                  >
                    <span>See how it works</span>
                    <ArrowRight
                      className="h-4 w-4 text-[var(--accent-primary)] transition-transform duration-200 group-hover:translate-x-1"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </a>
                )}
              </motion.div>
            </div>

            {/* Elevated Floating Glass Slot Checker Bar */}
            <motion.form
              onSubmit={handleFindSlots}
              variants={heroItemVariants(0.32, prefersReducedMotion)}
              initial="hidden"
              animate="visible"
              className="mx-auto mt-12 max-w-4xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)]/90 p-2.5 shadow-[var(--shadow-md)] backdrop-blur-md transition-shadow duration-300 focus-within:border-[var(--accent-primary-border)] focus-within:shadow-[0_18px_46px_rgba(79,70,229,0.12)] sm:p-3"
            >
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-2">
                <div className="min-h-[52px] rounded-xl px-2 py-1 transition-all duration-150 hover:bg-[var(--surface-subtle)]/70 focus-within:bg-[var(--surface-subtle)]/70 focus-within:ring-2 focus-within:ring-[var(--accent-primary)]/20 md:col-span-5 md:rounded-r-none md:border-r md:border-[var(--border-subtle)] md:pr-3">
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

                <div className="flex min-h-[52px] items-center gap-2.5 rounded-xl px-3.5 py-2 transition-all duration-150 hover:bg-[var(--surface-subtle)]/70 focus-within:bg-[var(--surface-subtle)]/70 focus-within:ring-2 focus-within:ring-[var(--accent-primary)]/20 md:col-span-4">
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
                    className="btn-sheen min-h-[48px] w-full rounded-xl px-5 shadow-[0_4px_14px_rgba(79,70,229,0.26)] transition-all duration-200 hover:shadow-[0_6px_20px_rgba(79,70,229,0.36)]"
                  >
                    Check Availability
                  </Button>
                </div>
              </div>
            </motion.form>
          </div>
        </section>

        {/* 2. Stats Strip (Card Containers + Top Accent Line + Count-Up) */}
        <motion.section
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16"
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
            {BOOKING_FACTS.map((item) => (
              <motion.div
                key={item.title}
                variants={cardItem}
                className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-6 shadow-[var(--shadow-xs)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400 opacity-80 transition-opacity duration-200 group-hover:opacity-100"
                />
                <p className="text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                  <CountUpMetric value={item.value} suffix={item.suffix} />
                </p>
                <h2 className="mt-2.5 text-sm font-bold text-[var(--ink-primary)]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </motion.div>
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
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Transparent hourly rates, seating capacity, and live availability.
              </p>
            </div>
            <Link
              to="/auditoriums"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] transition-colors hover:text-[var(--accent-primary-hover)]"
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

        {/* 4. How It Works — Elevated Step Cards with Animated Progress Connector */}
        <section
          id="how-it-works"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
        >
          <div
            ref={stepsRef}
            className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
          >
            <motion.div
              variants={sectionReveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left"
            >
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                How booking works
              </h2>
              <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                Four clear steps from checking an open date to downloading your verified voucher.
              </p>
            </motion.div>

            <div className="relative mt-10 lg:mt-12">
              {/* Desktop horizontal connector track + animated progress line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-10 right-10 top-6 hidden h-px bg-[var(--border-subtle)] lg:block"
              >
                <motion.div
                  initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                  animate={stepsInView ? { scaleX: 1 } : {}}
                  transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400"
                />
              </div>

              {/* Mobile vertical connector track + animated progress line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-10 left-[23px] top-6 w-px bg-[var(--border-subtle)] lg:hidden"
              >
                <motion.div
                  initial={{ scaleY: prefersReducedMotion ? 1 : 0 }}
                  animate={stepsInView ? { scaleY: 1 } : {}}
                  transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }}
                  style={{ transformOrigin: '50% 0%' }}
                  className="h-full w-full bg-gradient-to-b from-indigo-500 via-violet-500 to-indigo-400"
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
                      {/* Step Icon Node */}
                      <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--accent-primary-border)] bg-[var(--surface-canvas)] text-[var(--accent-primary)] shadow-[var(--shadow-xs)] transition-all duration-200">
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </div>

                      {/* Elevated Step Card */}
                      <div className="w-full flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]">
                        <span className="font-mono-num inline-flex rounded-full bg-[var(--accent-primary-subtle)] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[var(--accent-primary)]">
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
