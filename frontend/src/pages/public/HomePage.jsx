import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  CalendarDays,
  ArrowRight,
  ArrowDown,
  Search,
  Send,
  CreditCard,
  FileDown,
  FileCheck2,
  Bell,
  ShieldCheck,
} from 'lucide-react';
import { auditoriumApi } from '../../api/endpoints';
import { extractErrorMessage, formatCurrency, toDateKey } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import CustomDropdown from '../../components/ui/CustomDropdown';
import FeaturedAuditoriumsSlider from '../../components/venues/FeaturedAuditoriumsSlider';
import RevealOnScroll from '../../components/ui/RevealOnScroll';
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

const HERO_FEATURE_HIGHLIGHTS = [
  {
    icon: CalendarDays,
    title: 'Real-Time Availability',
    description: 'Check live calendar & open dates.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Payments',
    description: 'Pay safely with Razorpay.',
  },
  {
    icon: Bell,
    title: 'Smart Notifications',
    description: 'Get timely updates & reminders.',
  },
  {
    icon: FileCheck2,
    title: 'Verified Receipts',
    description: 'Download official PDF vouchers.',
  },
];

function getOptimizedHeroImage(url) {
  if (!url || typeof url !== 'string') return null;
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
    return url.replace('/upload/', '/upload/f_auto,q_auto,w_1400,c_fill/');
  }
  return url;
}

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

export default function HomePage() {
  const { isAuthenticated } = useAuth();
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

  const progressBarRef = useRef(null);
  const heroBgRef = useRef(null);

  // Subtle GPU-composited reading progress bar & restrained hero photo parallax
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = null;

    const updateScrollEffects = () => {
      const scrollY = window.scrollY || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
      if (heroBgRef.current && !reducedMotion && scrollY < 900) {
        const offset = Math.min(48, scrollY * 0.14);
        heroBgRef.current.style.transform = `translate3d(0, ${offset}px, 0)`;
      }
      rafId = null;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollEffects);
      }
    };

    updateScrollEffects();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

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

  const heroVenueImage = useMemo(() => {
    const venueWithPhoto = venues.find((v) => Array.isArray(v.images) && v.images[0]);
    return venueWithPhoto ? getOptimizedHeroImage(venueWithPhoto.images[0]) : null;
  }, [venues]);

  return (
    <div className="bg-[var(--surface-canvas)]">
      {/* Subtle 2px Reading Progress Indicator */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 z-30 h-[2px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* 1. Cinematic Split-Overlay Hero — Real auditorium photo + existing theme palette */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        {/* Right-side / background auditorium photography with gentle parallax & readability scrim */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div ref={heroBgRef} className="h-[112%] w-full -top-[4%] relative will-change-transform">
            {heroVenueImage ? (
              <img
                src={heroVenueImage}
                alt=""
                loading="eager"
                decoding="sync"
                fetchpriority="high"
                className="h-full w-full object-cover object-[75%_40%] opacity-35 dark:opacity-55 lg:ml-auto lg:w-[68%] lg:object-center"
              />
            ) : (
              <div className="bg-dot-grid absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_60%_70%_at_78%_38%,black_25%,transparent_100%)]" />
            )}
          </div>

          {/* Smooth left-to-right scrim preserving headline contrast in light and dark themes */}
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--surface-elevated)] via-[var(--surface-elevated)]/95 via-45% to-[var(--surface-elevated)]/20" />
          {/* Top & bottom subtle edge fades so navbar seam and feature row stay crisp */}
          <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[var(--surface-elevated)]/80 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[var(--surface-elevated)] via-[var(--surface-elevated)]/85 to-transparent" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 sm:pb-10 sm:pt-16 lg:px-8 lg:pt-20">
          {/* Headline & Copy (animation strictly on main text, booking bar stays instant) */}
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-canvas)]/90 px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
              <span
                className="h-2 w-2 rounded-full bg-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <span>Book · Manage · Confirm</span>
            </div>

            <h1 className="text-balance text-3xl font-extrabold leading-[1.08] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-[3.35rem]">
              <span className="block overflow-hidden pb-0.5">
                <span className="hero-curtain-line" style={{ animationDelay: '40ms' }}>
                  Book campus auditoriums
                </span>
              </span>{' '}
              <span className="block overflow-hidden pb-1">
                <span className="hero-curtain-line" style={{ animationDelay: '160ms' }}>
                  <span className="hero-accent-text">without</span> the back-and-forth.
                </span>
              </span>
            </h1>

            <p
              style={{ animationDelay: '280ms' }}
              className="hero-reveal mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg"
            >
              Check live availability, request your slot, pay securely, and download your receipt.
            </p>
          </div>

          {/* Horizontal Booking Search Bar (static & immediately interactive) */}
          <form
            onSubmit={handleFindSlots}
            className="mt-8 max-w-4xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-canvas)]/95 p-2 shadow-[var(--shadow-lg)] transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--accent-primary-border)] sm:p-2.5"
          >
            <div className="grid grid-cols-1 gap-2 md:grid-cols-12 md:items-center">
              <div className="min-h-14 rounded-xl bg-[var(--surface-elevated)] px-2 py-1 ring-1 ring-[var(--border-subtle)] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-5 md:rounded-r-none md:border-r md:border-[var(--border-subtle)] md:bg-transparent md:ring-0 md:hover:bg-[var(--surface-elevated)]/70">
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

              <label
                htmlFor="dock-date"
                className="flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl bg-[var(--surface-elevated)] px-3.5 py-2 ring-1 ring-[var(--border-subtle)] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-3 md:bg-transparent md:ring-0 md:hover:bg-[var(--surface-elevated)]/70"
              >
                <Calendar className="h-4 w-4 shrink-0 text-[var(--accent-primary-text)]" strokeWidth={1.75} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-tertiary)]">
                    Event date
                  </span>
                  <input
                    id="dock-date"
                    type="date"
                    min={toDateKey(new Date())}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="font-mono-num mt-0.5 min-h-[28px] w-full bg-transparent text-sm font-semibold text-[var(--ink-primary)] focus:outline-none"
                  />
                </span>
              </label>

              <div className="md:col-span-4 md:pl-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="h-12 w-full rounded-xl px-5 text-sm font-semibold shadow-[var(--shadow-sm)]"
                >
                  <Search className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="whitespace-nowrap">Check Availability</span>
                </Button>
              </div>
            </div>
          </form>

          {/* Compact Feature Highlight Cards */}
          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {HERO_FEATURE_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="group flex h-full items-start gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)]/92 p-4 shadow-[var(--shadow-xs)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary-text)] transition-transform duration-200 group-hover:scale-105">
                  <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold leading-snug text-[var(--ink-primary)]">{title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">{description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Scroll to explore cue */}
          <div className="mt-8 flex justify-center">
            <a
              href="#featured-auditoriums"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('featured-auditoriums')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="group inline-flex flex-col items-center gap-1.5 text-xs font-medium text-[var(--ink-tertiary)] transition-colors hover:text-[var(--ink-primary)]"
              aria-label="Scroll to featured auditoriums"
            >
              <span className="flex h-7 w-5 items-center justify-center rounded-full border border-[var(--border-strong)] transition-colors group-hover:border-[var(--accent-primary-border)]">
                <ArrowDown className="h-3 w-3 transition-transform duration-150 group-hover:translate-y-0.5" aria-hidden="true" />
              </span>
              <span>Scroll to explore</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. Featured Auditoriums */}
      <section id="featured-auditoriums" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <RevealOnScroll>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span
                aria-hidden="true"
                className="mb-3 block h-0.5 w-8 rounded-full bg-[var(--accent-primary)]"
              />
              <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                Featured auditoriums
              </h2>
              <p className="mt-1.5 max-w-[54ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                Transparent hourly rates, seating capacity, and live availability.
              </p>
            </div>
            <Link
              to="/auditoriums"
              className="group inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[var(--accent-primary-text)] transition-colors hover:bg-[var(--accent-primary-subtle)]"
            >
              <span>View all halls</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </div>
        </RevealOnScroll>

        <RevealOnScroll delay={100} className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <VenueCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <ErrorState title="Could not load auditoriums" message={error} onRetry={loadVenues} />
          ) : venues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                No auditoriums have been added yet
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sign in as an administrator to publish campus venues.
              </p>
            </div>
          ) : (
            <FeaturedAuditoriumsSlider venues={venues} />
          )}
        </RevealOnScroll>
      </section>

      {/* 3. Policy Facts Strip — Clean Hairline Dividers */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <h2 className="sr-only">Booking policies</h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-subtle)]">
            {BOOKING_FACTS.map((item, idx) => (
              <RevealOnScroll
                key={item.title}
                delay={idx * 110}
                className={idx === 0 ? 'md:pr-10' : idx === 1 ? 'md:px-10' : 'md:pl-10'}
              >
                <p className="font-mono-num text-3xl font-extrabold tracking-tight text-[var(--accent-primary-text)] sm:text-4xl">
                  {item.metric}
                </p>
                <h3 className="mt-2.5 text-sm font-bold text-[var(--ink-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 max-w-[36ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How Booking Works — Open Editorial Timeline */}
      <section id="how-it-works" className="bg-[var(--surface-canvas)]">
        <div className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <RevealOnScroll className="max-w-2xl">
            <span
              aria-hidden="true"
              className="mb-3 block h-0.5 w-8 rounded-full bg-[var(--accent-primary)]"
            />
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              How booking works
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Four clear steps from checking an open date to downloading your verified voucher.
            </p>
          </RevealOnScroll>

          <div className="relative mt-10">
            {/* Desktop horizontal connector with smooth traveling beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-6 right-[calc(25%-1.5rem)] top-[23px] hidden h-[2px] overflow-hidden rounded-full bg-[var(--border-strong)] lg:block"
            >
              <span className="timeline-beam-x block h-full w-[28%] rounded-full bg-gradient-to-r from-transparent via-[var(--accent-primary)] to-[var(--accent-secondary)]" />
            </div>

            {/* Mobile vertical connector with smooth traveling beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-8 left-[23px] top-6 w-[2px] overflow-hidden rounded-full bg-[var(--border-strong)] lg:hidden"
            >
              <span className="timeline-beam-y block h-[28%] w-full rounded-full bg-gradient-to-b from-transparent via-[var(--accent-primary)] to-[var(--accent-secondary)]" />
            </div>

            <ol className="grid grid-cols-1 gap-8 lg:grid-cols-4 lg:gap-8">
              {HOW_IT_WORKS_STEPS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="group relative flex items-start gap-4 lg:flex-col lg:gap-5"
                  >
                    <div
                      style={{ animationDelay: `${idx * 1.2}s` }}
                      className="timeline-step-pulse relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-primary-border)] bg-[var(--surface-elevated)] text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)] transition-[border-color,box-shadow,transform] duration-200 group-hover:-translate-y-0.5 group-hover:border-[var(--accent-primary)] group-hover:shadow-[var(--shadow-sm)]"
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>

                    <div className="min-w-0 pt-0.5 lg:pt-0">
                      <span className="font-mono-num text-xs font-bold tracking-wide text-[var(--accent-primary-text)]">
                        Step {item.step}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-[var(--ink-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* 5. Closing Action Band */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <RevealOnScroll className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-7 shadow-[var(--shadow-xs)] sm:p-10 md:flex-row md:items-center lg:p-12">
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
              <Button variant="primary" size="lg" className="group h-11 w-full rounded-xl px-6 shadow-[var(--shadow-sm)] sm:w-auto">
                <span>Browse auditoriums</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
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
        </RevealOnScroll>
      </section>
    </div>
  );
}
