import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  Clock,
  FileCheck2,
  CalendarDays,
  Zap,
  BadgeCheck,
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

const VALUE_PROPS = [
  {
    title: 'No double bookings',
    description: 'Real-time overlap locking protects every approved slot automatically.',
    icon: ShieldCheck,
    tone: 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]',
  },
  {
    title: '12-hour payment hold',
    description: 'Complete payment securely via Razorpay after admin approval.',
    icon: Clock,
    tone: 'bg-[var(--status-approved-bg)] text-[var(--status-approved-ink)]',
  },
  {
    title: 'Instant PDF receipts',
    description: 'Verified payment vouchers ready to preview or download anytime.',
    icon: FileCheck2,
    tone: 'bg-[var(--accent-secondary-subtle)] text-[var(--accent-secondary)]',
  },
  {
    title: 'Live slot calendar',
    description: 'Inspect open and reserved dates on each venue page before requesting.',
    icon: CalendarDays,
    tone: 'bg-[var(--status-pending-bg)] text-[var(--status-pending-ink)]',
  },
  {
    title: 'Fast admin approval',
    description: 'Track pending requests and receive real-time status notifications.',
    icon: Zap,
    tone: 'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-ink)]',
  },
  {
    title: 'Verified campus venues',
    description: 'Transparent hourly rates, seating capacity, and installed equipment.',
    icon: BadgeCheck,
    tone: 'bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Pick a venue & slot',
    description: 'Check real-time availability on the hall’s live calendar.',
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
    description: 'Once approved, confirm your slot via secure online payment.',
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
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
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

  const selectedVenueObj = venues.find((v) => v._id === selectedVenueId) || null;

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
      {/* Hero with subtle animated mesh + masked dot grid */}
      <section className="relative overflow-x-clip bg-[var(--surface-elevated)] pb-14 pt-10 sm:pb-16 sm:pt-14 lg:pb-24 lg:pt-16">
        {/* Background Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="bg-dot-grid absolute inset-0 opacity-65 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
          <div className="animate-mesh-a absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#5143D9]/12 blur-3xl dark:bg-[#6C5CE7]/18" />
          <div className="animate-mesh-b absolute -right-24 top-12 h-96 w-96 rounded-full bg-[#0F8A82]/10 blur-3xl dark:bg-[#22B8AE]/14" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy (staggered entrance) */}
            <div className="lg:col-span-6">
              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="text-4xl font-bold leading-[1.06] tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.7rem]"
              >
                Find the top{' '}
                <span className="relative inline-block">
                  <span>Auditoriums</span>
                  <svg
                    viewBox="0 0 220 12"
                    fill="none"
                    className="absolute -bottom-1 left-0 w-full text-[var(--accent-primary)]/50"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 9C56 2.5 148 1.5 218 8.5"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{' '}
                on campus.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 max-w-lg text-base leading-relaxed text-[var(--ink-secondary)]"
              >
                Compare seating capacity and hourly rates, check live hall calendars, request your event slot, and download verified PDF receipts in one calm platform.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
              >
                <Link to="/auditoriums" className="w-full sm:w-auto">
                  <Button variant="primary" size="lg" className="w-full rounded-xl shadow-[var(--shadow-sm)] sm:w-auto">
                    Discover halls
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
                    How it works
                    <ArrowRight className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                )}
              </motion.div>
            </div>

            {/* Right Venue Showcase Card */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.52, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative lg:col-span-6"
            >
              {loading ? (
                <div className="skeleton-pulse aspect-[4/3] w-full rounded-2xl" />
              ) : leadVenue ? (
                <Link
                  to={`/auditoriums/${leadVenue._id}`}
                  className="group relative block overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] shadow-[var(--shadow-lg)] transition-transform duration-300 hover:-translate-y-1"
                >
                  <VenueImage
                    src={Array.isArray(leadVenue.images) ? leadVenue.images[0] : null}
                    alt={leadVenue.name}
                    aspect="aspect-[4/3]"
                    priority
                    className="transition-transform duration-700 ease-out group-hover:scale-105"
                  />

                  {/* Top-left subtle availability pill */}
                  <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                    <span>Live calendar ready</span>
                  </div>

                  {/* Top-right glassmorphic price/seats badge */}
                  <div className="absolute right-4 top-4 rounded-2xl border border-white/30 bg-[var(--surface-elevated)]/90 px-3.5 py-2 text-right shadow-[var(--shadow-sm)] backdrop-blur-md">
                    <p className="font-mono-num text-sm font-bold text-[var(--accent-primary)]">
                      {formatCurrency(leadVenue.basePrice)}/hr
                    </p>
                    <p className="font-mono-num text-[11px] font-semibold text-[var(--ink-secondary)]">
                      {Number(leadVenue.capacity || 0).toLocaleString('en-IN')} seats
                    </p>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/78 via-black/32 to-transparent p-5 text-white">
                    <p className="text-xl font-bold tracking-tight">{leadVenue.name}</p>
                    <p className="mt-0.5 text-xs font-medium text-white/85">
                      Open venue details to inspect slots & reserve
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-8 text-center">
                  <Building2 className="h-10 w-10 text-[var(--accent-primary)]/60" aria-hidden="true" />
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

          {/* Elevated Floating Search Dock with CustomDropdown */}
          <form
            onSubmit={handleFindSlots}
            className="relative z-20 mx-auto mt-8 max-w-5xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 shadow-[var(--shadow-lg)] lg:-mb-28 lg:mt-12"
          >
            <div className="grid grid-cols-1 gap-2 md:grid-cols-12 md:items-center">
              <div className="rounded-xl px-2 py-1 transition-colors hover:bg-[var(--surface-subtle)]/50 md:col-span-5 md:border-r md:border-[var(--border-subtle)]">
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

              <div className="flex items-center gap-2.5 rounded-xl px-4 py-2 transition-colors hover:bg-[var(--surface-subtle)]/50 md:col-span-4 md:border-r md:border-[var(--border-subtle)]">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <label htmlFor="dock-date" className="block text-[11px] font-semibold text-[var(--ink-tertiary)]">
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

              <div className="flex items-center justify-between gap-3 rounded-xl px-4 py-1.5 md:col-span-3">
                <div className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--ink-tertiary)]">Seats</p>
                    <p className="font-mono-num text-sm font-semibold text-[var(--ink-primary)]">
                      {selectedVenueObj
                        ? Number(selectedVenueObj.capacity || 0).toLocaleString('en-IN')
                        : 'Any'}
                    </p>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.94 }}
                  whileHover={{ scale: 1.04 }}
                  aria-label="Open venue calendar and availability"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-[0_8px_20px_rgba(81,67,217,0.35)] transition-colors hover:bg-[var(--accent-primary-hover)]"
                >
                  <Search className="h-5 w-5" aria-hidden="true" />
                </motion.button>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* Expanded 6-Card Value Propositions (3x2 Grid) */}
      <motion.section
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8 lg:pt-28"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VALUE_PROPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="group flex items-start gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-5 shadow-[var(--shadow-xs)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[var(--ink-primary)]">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* Compact 4-Step How It Works Section */}
      <motion.section
        id="how-it-works"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-14 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              How it works
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Four simple steps from checking a calendar to downloading your verified voucher.
            </p>
          </div>
        </div>

        <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4 shadow-[var(--shadow-xs)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]"
              >
                {/* Connecting dashed line on desktop between cards */}
                {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none hidden lg:block lg:absolute lg:-right-4 lg:top-8 lg:w-4 lg:border-t lg:border-dashed lg:border-[var(--border-strong)]"
                  />
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num inline-flex items-center rounded-full bg-[var(--accent-primary-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                    {item.step}
                  </span>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--accent-primary)]"
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[var(--ink-primary)]">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* Featured Auditoriums */}
      <motion.section
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              Featured auditoriums
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Transparent hourly rates, installed equipment, and live availability.
            </p>
          </div>
          <Link
            to="/auditoriums"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline"
          >
            View all halls
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-6 py-14 text-center">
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
    </div>
  );
}
