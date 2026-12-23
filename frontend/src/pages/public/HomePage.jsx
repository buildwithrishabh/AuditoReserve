import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, MotionConfig, useInView, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import {
  MapPin,
  Calendar,
  CalendarDays,
  ArrowRight,
  Send,
  CreditCard,
  FileDown,
  ShieldCheck,
  Clock,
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

const HERO_ASSURANCES = [
  { icon: CalendarDays, label: 'No login needed to check dates' },
  { icon: Clock, label: '12-hour hold after approval' },
  { icon: ShieldCheck, label: 'Server-side overlap protection' },
];

const EASE_OUT = [0.16, 1, 0.3, 1];

const heroItemVariants = (delay = 0, shouldReduceMotion = false) => ({
  hidden: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, delay, ease: EASE_OUT },
  },
});

const sectionReveal = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE_OUT },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
    },
  },
};

const cardItem = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: EASE_OUT },
  },
};

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const stepsRef = useRef(null);
  const stepsInView = useInView(stepsRef, { once: true, amount: 0.25 });
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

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
        {/* Hairline Scroll Progress Indicator */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ scaleX, transformOrigin: '0% 50%' }}
            className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] bg-[var(--accent-primary)]"
          />
        )}

        {/* 1. Centered Hero — Studio-lit surface band with tool directly below copy */}
        <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] py-16 sm:py-20 lg:py-24">
          {/* Subtle static studio radial tint behind headline (respects light & dark theme) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(79,70,229,0.075),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(99,102,241,0.14),transparent_70%)]"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-9 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="max-w-2xl text-center lg:text-left">
              <motion.div
                variants={heroItemVariants(0, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[var(--accent-primary-text)]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
                Campus venue booking
              </motion.div>
              <motion.h1
                variants={heroItemVariants(0, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.045em] text-[var(--ink-primary)] sm:text-5xl lg:text-[3.8rem]"
              >
                Book campus auditoriums without the back-and-forth.
              </motion.h1>

              <motion.p
                variants={heroItemVariants(0.06, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg"
              >
                Compare seating, hourly rates, and open dates across campus halls. Submit a request for admin approval and download your verified PDF receipt.
              </motion.p>
            </div>

            {venues[0] && (
              <motion.div
                variants={heroItemVariants(0.08, prefersReducedMotion)}
                initial="hidden"
                animate="visible"
                className="relative mx-auto w-full max-w-xl lg:max-w-none"
              >
                <Link
                  to={`/auditoriums/${venues[0]._id}`}
                  className="group relative block overflow-hidden rounded-[1.75rem] border border-[var(--border-strong)] bg-[var(--surface-subtle)] shadow-[var(--shadow-lg)]"
                  aria-label={`View ${venues[0].name}`}
                >
                  <VenueImage
                    src={Array.isArray(venues[0].images) ? venues[0].images[0] : null}
                    alt={venues[0].name}
                    aspect="aspect-[16/10] lg:aspect-[1.18/1]"
                    priority
                    className="transition-transform duration-700 group-hover:scale-[1.035]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/5 to-transparent" aria-hidden="true" />
                  <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-slate-950/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md sm:left-5 sm:top-5">
                    Featured venue
                  </div>
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white sm:p-6">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">Campus auditorium</p>
                      <h2 className="mt-1 truncate text-xl font-bold tracking-tight sm:text-2xl">{venues[0].name}</h2>
                      <p className="mt-1 text-sm text-white/80">{Number(venues[0].capacity || 0).toLocaleString('en-IN')} seats · {formatCurrency(venues[0].basePrice)}/hr</p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            )}
            </div>

            {/* Primary Task Above the Fold: Elevated Slot Checker Bar */}
            <motion.form
              onSubmit={handleFindSlots}
              variants={heroItemVariants(0.12, prefersReducedMotion)}
              initial="hidden"
              animate="visible"
              className="mx-auto mt-10 max-w-5xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-2 shadow-[var(--shadow-md)] transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--accent-primary-border)] sm:p-2.5"
            >
              <div className="grid grid-cols-1 gap-2 md:grid-cols-12 md:items-center">
                <div className="min-h-14 rounded-xl bg-[var(--surface-elevated)] px-2 py-1 ring-1 ring-[var(--border-subtle)] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-5 md:rounded-r-none md:ring-0 md:border-r md:border-[var(--border-subtle)] md:bg-transparent md:hover:bg-[var(--surface-elevated)]/70">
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

                <div className="flex min-h-14 items-center gap-2.5 rounded-xl bg-[var(--surface-elevated)] px-3.5 py-2 ring-1 ring-[var(--border-subtle)] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-4 md:bg-transparent md:ring-0 md:hover:bg-[var(--surface-elevated)]/70">
                  <Calendar className="h-4 w-4 shrink-0 text-[var(--accent-primary-text)]" strokeWidth={1.75} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="dock-date"
                      className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-tertiary)]"
                    >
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
                  <motion.div
                    whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
                  >
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="h-12 w-full rounded-xl px-5 shadow-[var(--shadow-sm)]"
                    >
                      Check Availability
                    </Button>
                  </motion.div>
                </div>
              </div>
            </motion.form>

            {/* Quiet Secondary Links & Factual Assurances */}
            <motion.div
              variants={heroItemVariants(0.18, prefersReducedMotion)}
              initial="hidden"
              animate="visible"
              className="mx-auto mt-6 flex max-w-4xl flex-col items-center gap-5"
            >
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-semibold">
                <Link
                  to="/auditoriums"
                  className="group inline-flex items-center gap-1.5 text-[var(--accent-primary-text)] transition-opacity hover:opacity-80"
                >
                  <span>Browse all auditoriums</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
                <span aria-hidden="true" className="hidden h-3.5 w-px bg-[var(--border-strong)] sm:inline-block" />
                {isAuthenticated ? (
                  <Link
                    to={workspacePath}
                    className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
                  >
                    Open {isAdmin ? 'admin console' : 'dashboard'}
                  </Link>
                ) : (
                  <a
                    href="#how-it-works"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
                  >
                    See how it works
                  </a>
                )}
              </div>

              <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--ink-tertiary)]">
                {HERO_ASSURANCES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.label} className="inline-flex items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary-text)]" strokeWidth={1.75} aria-hidden="true" />
                      <span>{item.label}</span>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          </div>
        </section>

        {/* 2. Featured Auditoriums — Visual centerpiece immediately below the hero */}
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
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary-text)] transition-opacity hover:opacity-80"
            >
              <span>View all halls</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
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

        {/* 3. Policy Facts Strip — Clean Hairline Dividers */}
        <motion.section
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="border-y border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-subtle)]">
              {BOOKING_FACTS.map((item, idx) => (
                <motion.div
                  key={item.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.08, ease: EASE_OUT }}
                  className={idx === 0 ? 'md:pr-10' : idx === 1 ? 'md:px-10' : 'md:pl-10'}
                >
                  <p className="font-mono-num text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                    {item.metric}
                  </p>
                  <h2 className="mt-2 text-sm font-bold text-[var(--ink-primary)]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 max-w-[34ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {item.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* 4. How Booking Works — Open Editorial Timeline (No Extra Nested Card Boxes) */}
        <section id="how-it-works" className="bg-[var(--surface-canvas)]">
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

            <div className="relative mt-12">
              {/* Desktop horizontal connector track + animated solid progress line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-6 right-12 top-6 hidden h-px bg-[var(--border-subtle)] lg:block"
              >
                <motion.div
                  initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
                  animate={stepsInView ? { scaleX: 1 } : {}}
                  transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.1 }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-[var(--accent-primary)]"
                />
              </div>

              {/* Mobile vertical connector track + animated solid progress line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-8 left-[23px] top-6 w-px bg-[var(--border-subtle)] lg:hidden"
              >
                <motion.div
                  initial={{ scaleY: prefersReducedMotion ? 1 : 0 }}
                  animate={stepsInView ? { scaleY: 1 } : {}}
                  transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.1 }}
                  style={{ transformOrigin: '50% 0%' }}
                  className="h-full w-full bg-[var(--accent-primary)]"
                />
              </div>

              <motion.ol
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className="grid grid-cols-1 gap-8 lg:grid-cols-4 lg:gap-8"
              >
                {HOW_IT_WORKS_STEPS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.li
                      key={item.step}
                      variants={cardItem}
                      className="relative flex items-start gap-4 lg:flex-col lg:gap-5"
                    >
                      <motion.div
                        initial={prefersReducedMotion ? false : { scale: 0.85, opacity: 0 }}
                        animate={stepsInView ? { scale: 1, opacity: 1 } : {}}
                        transition={{ duration: 0.35, ease: EASE_OUT }}
                        className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-primary-border)] bg-[var(--surface-elevated)] text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)]"
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                      </motion.div>

                      <div className="min-w-0 pt-0.5 lg:pt-0">
                        <span className="font-mono-num text-xs font-bold tracking-wide text-[var(--accent-primary-text)]">
                          STEP {item.step}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-[var(--ink-primary)]">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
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

        {/* 5. Closing Action Band — Clear next step at bottom of scroll */}
        <motion.section
          variants={sectionReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]"
        >
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center lg:px-8 lg:py-16">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                Ready to reserve a hall?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
                Browse open dates across campus auditoriums or sign in to submit your next event request.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Link to="/auditoriums" className="w-full sm:w-auto">
                <Button variant="primary" size="lg" className="h-11 w-full rounded-xl px-6 sm:w-auto">
                  Browse auditoriums
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/register" className="w-full sm:w-auto">
                  <Button variant="secondary" size="lg" className="h-11 w-full rounded-xl px-6 sm:w-auto">
                    Create account
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </motion.section>
      </div>
    </MotionConfig>
  );
}
