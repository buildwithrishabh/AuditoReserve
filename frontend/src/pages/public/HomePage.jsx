import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  Layers,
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

const HERO_TRUST_POINTS = [
  { icon: ShieldCheck, label: 'Zero double-booking conflicts' },
  { icon: Clock, label: '12-hour post-approval hold' },
  { icon: Layers, label: 'Verified PDF receipts' },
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
    <div className="bg-[var(--surface-canvas)]">
      {/* 1. Centered Editorial Hero — No heavy hero image blocking LCP */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] py-16 sm:py-22 lg:py-26">
        {/* Subtle masked dot-grid & top indigo radial glow */}
        <div
          aria-hidden="true"
          className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_68%_60%_at_50%_18%,black_30%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[340px] bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(79,70,229,0.12),transparent_72%)] dark:bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(99,102,241,0.18),transparent_72%)]"
        />

        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center animate-fade-in">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
              <span>Campus auditorium reservations, simplified</span>
            </div>

            <h1 className="text-balance text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--ink-primary)] sm:text-5xl lg:text-[3.75rem]">
              Book campus auditoriums{' '}
              <span className="text-[var(--accent-primary-text)]">without the back-and-forth.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-[58ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              Compare seating capacity, hourly tariffs, and live calendars across every hall. Submit a request for admin review, pay securely, and download your verified PDF receipt.
            </p>
          </div>

          {/* Primary Task Above the Fold: Elevated Slot Checker Dock */}
          <form
            onSubmit={handleFindSlots}
            className="mx-auto mt-10 max-w-4xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-2 shadow-[var(--shadow-lg)] transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--accent-primary-border)] sm:p-2.5 animate-fade-in"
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
                className="flex min-h-14 cursor-pointer items-center gap-2.5 rounded-xl bg-[var(--surface-elevated)] px-3.5 py-2 ring-1 ring-[var(--border-subtle)] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[var(--border-focus)] md:col-span-4 md:bg-transparent md:ring-0 md:hover:bg-[var(--surface-elevated)]/70"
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

              <div className="md:col-span-3 md:pl-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="h-12 w-full rounded-xl px-5 shadow-[var(--shadow-sm)]"
                >
                  Check availability
                </Button>
              </div>
            </div>
          </form>

          {/* Secondary Action Links */}
          <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-semibold">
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

          {/* Quiet Trust Points Row */}
          <ul className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-center gap-x-7 gap-y-3 border-t border-[var(--border-subtle)] pt-6 text-xs font-medium text-[var(--ink-secondary)]">
            {HERO_TRUST_POINTS.map(({ icon: Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0 text-[var(--accent-secondary)]" strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 2. Featured Auditoriums */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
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
            <div className={featuredGridClass}>
              {featuredVenues.map((venue, idx) => (
                <div
                  key={venue._id}
                  className={
                    featuredVenues.length === 3 && idx === 0
                      ? 'h-full md:col-span-2 lg:col-span-1'
                      : 'h-full'
                  }
                >
                  <VenueCard venue={venue} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Policy Facts Strip — Clean Hairline Dividers */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <h2 className="sr-only">Booking policies</h2>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-[var(--border-subtle)]">
            {BOOKING_FACTS.map((item, idx) => (
              <div
                key={item.title}
                className={idx === 0 ? 'md:pr-10' : idx === 1 ? 'md:px-10' : 'md:pl-10'}
              >
                <p className="font-mono-num text-3xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                  {item.metric}
                </p>
                <h3 className="mt-2 text-sm font-bold text-[var(--ink-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 max-w-[34ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How Booking Works — Open Editorial Timeline */}
      <section id="how-it-works" className="bg-[var(--surface-canvas)]">
        <div className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8 lg:py-18">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              How booking works
            </h2>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              Four clear steps from checking an open date to downloading your verified voucher.
            </p>
          </div>

          <div className="relative mt-10">
            {/* Desktop horizontal connector stopping cleanly at Step 04 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-6 right-[calc(25%-1.5rem)] top-6 hidden h-px bg-[var(--border-strong)] lg:block"
            />

            {/* Mobile vertical connector */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-8 left-[23px] top-6 w-px bg-[var(--border-strong)] lg:hidden"
            />

            <ol className="grid grid-cols-1 gap-8 lg:grid-cols-4 lg:gap-8">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.step}
                    className="relative flex items-start gap-4 lg:flex-col lg:gap-5"
                  >
                    <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-primary-border)] bg-[var(--surface-elevated)] text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)]">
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
      <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]">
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
      </section>
    </div>
  );
}
